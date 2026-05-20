import "server-only";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email/resend";
import { RegistrationConfirmation } from "@/lib/email/templates/RegistrationConfirmation";
import { PaymentSubmitted } from "@/lib/email/templates/PaymentSubmitted";
import { PaymentVerified } from "@/lib/email/templates/PaymentVerified";
import { PaymentRejected } from "@/lib/email/templates/PaymentRejected";
import { formatColombo, formatLKR } from "@/lib/format";
import type { EmailJob } from "./queue";

type PaymentTransactionRow = {
  id: string;
  event_id: string;
  club_id: string | null;
  payer_id: string | null;
  amount: string | number | null;
  currency: string | null;
  details: Record<string, unknown> | null;
};

type EventRow = {
  name: string;
};

type ProfileRow = {
  name: string | null;
  email: string | null;
};

// Single entry point the worker route + dev synchronous dispatcher call into.
// Each branch loads what it needs, renders the template, and sends.
export async function dispatchEmailJob(job: EmailJob): Promise<void> {
  switch (job.type) {
    case "registration_confirmation":
      await sendRegistrationConfirmation(job.registrationId);
      return;
    case "payment_submitted":
      await sendPaymentEmail(job.transactionId, "submitted");
      return;
    case "payment_verified":
      await sendPaymentEmail(job.transactionId, "verified");
      return;
    case "payment_rejected":
      await sendPaymentEmail(job.transactionId, "rejected", job.reason);
      return;

    default: {
      // Exhaustiveness guard — adding a new job type surfaces here at compile time.
      const _exhaustive: never = job;
      throw new Error(`Unhandled email job: ${JSON.stringify(_exhaustive)}`);
    }
  }
}

async function sendRegistrationConfirmation(registrationId: string): Promise<void> {
  const admin = createSupabaseAdminClient();

  const { data: reg, error } = await admin
    .from("event_registrations")
    .select(
      "id, event_id, user_id, club_id, registration_form_id, is_early_bird, payment_status, confirmation_email_sent, email_metadata",
    )
    .eq("id", registrationId)
    .maybeSingle();

  if (error || !reg) {
    throw new Error(
      `[queue] registration_confirmation: row not found (${registrationId})`,
    );
  }

  // Idempotency: don't double-send if we already have a Resend message id.
  const meta = (reg as { email_metadata?: { id?: string } | null })
    .email_metadata;
  if (meta && typeof meta.id === "string" && meta.id.length > 0) {
    return;
  }

  const regRow = reg as {
    id: string;
    event_id: string;
    user_id: string;
    club_id: string | null;
    registration_form_id: string;
    is_early_bird: boolean;
  };

  const [eventRes, formRes, userRes, clubRes] = await Promise.all([
    admin
      .from("district_events")
      .select("name, event_date, event_time, location")
      .eq("id", regRow.event_id)
      .maybeSingle(),
    admin
      .from("event_registration_forms")
      .select("ticket_price, early_bird_ticket_price, settings")
      .eq("id", regRow.registration_form_id)
      .maybeSingle(),
    admin
      .from("user_profiles")
      .select("name, email")
      .eq("id", regRow.user_id)
      .maybeSingle(),
    regRow.club_id
      ? admin
          .from("club_profiles")
          .select("name")
          .eq("id", regRow.club_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  const event = eventRes.data as {
    name: string;
    event_date: string;
    event_time: string | null;
    location: string | null;
  } | null;
  const form = formRes.data as {
    ticket_price: string;
    early_bird_ticket_price: string | null;
    settings: Record<string, unknown> | null;
  } | null;
  const user = userRes.data as { name: string | null; email: string | null } | null;
  const club = clubRes.data as { name: string } | null;

  if (!event || !user?.email) {
    throw new Error("[queue] registration_confirmation: missing event or email");
  }

  const priceRaw =
    regRow.is_early_bird && form?.early_bird_ticket_price
      ? form.early_bird_ticket_price
      : form?.ticket_price;
  const confirmationMessage =
    typeof form?.settings === "object" && form.settings !== null
      ? ((form.settings as { confirmation_message?: string }).confirmation_message ?? null)
      : null;

  const result = await sendEmail({
    to: user.email,
    subject: `You're registered for ${event.name}`,
    react: RegistrationConfirmation({
      memberName: user.name ?? user.email,
      eventName: event.name,
      eventDate: formatColombo(event.event_date),
      eventTime: event.event_time,
      location: event.location,
      clubName: club?.name ?? null,
      isEarlyBird: regRow.is_early_bird,
      price: formatLKR(priceRaw),
      paymentStatus: "Pending — your club will submit payment shortly.",
      confirmationMessage,
    }),
  });

  if (!result.ok) {
    throw new Error(`[queue] resend failed: ${result.error}`);
  }

  // Record send so the next replay short-circuits.
  await admin
    .from("event_registrations")
    .update({
      confirmation_email_sent: true,
      confirmation_email_sent_at: new Date().toISOString(),
      email_metadata: { id: result.id },
    })
    .eq("id", registrationId);

  console.info("[queue] sent registration_confirmation", {
    registrationId,
    resendId: result.id,
    to: maskEmail(user.email),
  });
}

async function sendPaymentEmail(
  transactionId: string,
  kind: "submitted" | "verified" | "rejected",
  reason?: string,
): Promise<void> {
  const admin = createSupabaseAdminClient();

  const { data: txn, error } = await admin
    .from("payment_transactions")
    .select("id, event_id, club_id, payer_id, amount, currency, details")
    .eq("id", transactionId)
    .maybeSingle();

  if (error || !txn) {
    throw new Error(`[queue] payment_${kind}: transaction not found (${transactionId})`);
  }
  const row = txn as PaymentTransactionRow;
  if (!row.payer_id) {
    throw new Error(`[queue] payment_${kind}: no payer_id on transaction`);
  }

  const [eventRes, payerRes] = await Promise.all([
    admin
      .from("district_events")
      .select("name")
      .eq("id", row.event_id)
      .maybeSingle(),
    admin
      .from("user_profiles")
      .select("name, email")
      .eq("id", row.payer_id)
      .maybeSingle(),
  ]);

  const event = eventRes.data as EventRow | null;
  const payer = payerRes.data as ProfileRow | null;
  if (!event || !payer?.email) {
    throw new Error(`[queue] payment_${kind}: missing event or payer email`);
  }

  const regIds = Array.isArray(row.details?.registration_ids)
    ? (row.details.registration_ids as string[])
    : [];
  const amount = formatLKR(row.amount);
  const reference =
    typeof row.details?.reference === "string"
      ? (row.details.reference as string)
      : "—";

  let subject: string;
  let react: React.ReactElement;

  switch (kind) {
    case "submitted":
      subject = `Payment received for ${event.name}`;
      react = PaymentSubmitted({
        payerName: payer.name ?? payer.email,
        eventName: event.name,
        amount,
        registrationCount: regIds.length,
        reference,
      });
      break;
    case "verified":
      subject = `Payment verified for ${event.name}`;
      react = PaymentVerified({
        payerName: payer.name ?? payer.email,
        eventName: event.name,
        amount,
        registrationCount: regIds.length,
      });
      break;
    case "rejected": {
      const finalReason =
        reason ??
        (typeof row.details?.rejection_reason === "string"
          ? (row.details.rejection_reason as string)
          : "No reason provided.");
      const base =
        process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
        "http://localhost:3000";
      subject = `Payment needs re-submit for ${event.name}`;
      react = PaymentRejected({
        payerName: payer.name ?? payer.email,
        eventName: event.name,
        amount,
        reason: finalReason,
        resubmitUrl: `${base}/dashboard/club/payments/new`,
      });
      break;
    }
  }

  const result = await sendEmail({ to: payer.email, subject, react });
  if (!result.ok) {
    throw new Error(`[queue] resend failed: ${result.error}`);
  }

  console.info(`[queue] sent payment_${kind}`, {
    transactionId,
    resendId: result.id,
    to: maskEmail(payer.email),
  });
}

function maskEmail(email: string): string {
  const [user, domain] = email.split("@");
  if (!domain) return "***";
  const masked =
    user.length <= 2
      ? user[0] + "*"
      : user[0] + "*".repeat(Math.max(1, user.length - 2)) + user[user.length - 1];
  return `${masked}@${domain}`;
}
