"use server";

import { revalidatePath } from "next/cache";
import { fromZonedTime } from "date-fns-tz";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  isClubOfficerOf,
  isDistrictOfficer,
  requireDistrictOfficer,
  requireUser,
} from "@/lib/auth/session";
import { getActiveClubInfo } from "@/lib/auth/active-club";
import { enqueueEmail } from "@/lib/queue";
import { logAudit } from "@/lib/audit";
import {
  PAYMENT_TOLERANCE_LKR,
  rejectPaymentSchema,
  submitBulkPaymentSchema,
  verifyPaymentSchema,
  type PaymentMethod,
  type PaymentStatus,
  type RejectPaymentInput,
  type SubmitBulkPaymentInput,
  type VerifyPaymentInput,
} from "@/lib/validators/payments";
import type { ActionResult } from "./auth";

const DISTRICT_TIMEZONE = "Asia/Colombo";

// ============================================================================
// Types returned to the UI
// ============================================================================

export type PaymentRow = {
  id: string;
  event_id: string;
  event_name: string;
  club_id: string | null;
  club_name: string | null;
  payer_id: string | null;
  payer_name: string | null;
  payer_email: string | null;
  amount: string;
  currency: string;
  status: PaymentStatus;
  method: PaymentMethod | null;
  reference: string | null;
  paid_at: string | null;
  registration_count: number;
  created_at: string;
};

export type PaymentDetail = PaymentRow & {
  proof_path: string | null;
  notes: string | null;
  rejection_reason: string | null;
  server_computed_total: string | null;
  verified_at: string | null;
  registrations: Array<{
    id: string;
    user_id: string;
    member_name: string | null;
    member_email: string | null;
    is_early_bird: boolean;
    payment_status: string;
  }>;
};

export type PendingRegistrationOption = {
  id: string;
  user_id: string;
  member_name: string | null;
  member_email: string | null;
  is_early_bird: boolean;
  unit_price: number; // LKR for that registration's tier
};

// ============================================================================
// Wizard helpers
// ============================================================================

// Step 1: events for which this club has any registrations they could pay for.
export async function listEventsWithPendingForClub(): Promise<
  Array<{ id: string; name: string; pending_count: number }>
> {
  const { clubId } = await getActiveClubInfo();
  if (!clubId) return [];

  const admin = createSupabaseAdminClient();

  const { data: regs, error } = await admin
    .from("event_registrations")
    .select("event_id, payment_status, payment_transaction_id")
    .eq("club_id", clubId)
    .eq("payment_status", "pending")
    .is("payment_transaction_id", null);

  if (error) {
    console.warn("[payments] listEvents failed", error.message);
    return [];
  }

  const counts = new Map<string, number>();
  for (const r of (regs ?? []) as Array<{ event_id: string }>) {
    counts.set(r.event_id, (counts.get(r.event_id) ?? 0) + 1);
  }
  const ids = Array.from(counts.keys());
  if (ids.length === 0) return [];

  const { data: events } = await admin
    .from("district_events")
    .select("id, name")
    .in("id", ids);

  return ((events ?? []) as Array<{ id: string; name: string }>).map((e) => ({
    id: e.id,
    name: e.name,
    pending_count: counts.get(e.id) ?? 0,
  }));
}

// Step 2: the registrations selectable for an event.
export async function listPayableRegistrations(
  eventId: string,
): Promise<PendingRegistrationOption[]> {
  const { clubId } = await getActiveClubInfo();
  if (!clubId) return [];

  const admin = createSupabaseAdminClient();
  const { data: regs, error } = await admin
    .from("event_registrations")
    .select(
      "id, user_id, is_early_bird, registration_form_id",
    )
    .eq("club_id", clubId)
    .eq("event_id", eventId)
    .eq("payment_status", "pending")
    .is("payment_transaction_id", null)
    .order("created_at", { ascending: true });

  if (error) {
    console.warn("[payments] listPayable failed", error.message);
    return [];
  }
  const rows =
    (regs ?? []) as Array<{
      id: string;
      user_id: string;
      is_early_bird: boolean;
      registration_form_id: string;
    }>;
  if (rows.length === 0) return [];

  // Join in the form prices and the member's name/email.
  const formIds = Array.from(new Set(rows.map((r) => r.registration_form_id)));
  const userIds = Array.from(new Set(rows.map((r) => r.user_id)));

  const [formsRes, usersRes] = await Promise.all([
    admin
      .from("event_registration_forms")
      .select("id, ticket_price, early_bird_ticket_price")
      .in("id", formIds),
    admin
      .from("user_profiles")
      .select("id, name, email")
      .in("id", userIds),
  ]);

  const formPrices = new Map<
    string,
    { ticket: number; early?: number | null }
  >();
  for (const f of (formsRes.data ?? []) as Array<{
    id: string;
    ticket_price: string;
    early_bird_ticket_price: string | null;
  }>) {
    formPrices.set(f.id, {
      ticket: Number(f.ticket_price),
      early:
        f.early_bird_ticket_price && f.early_bird_ticket_price !== ""
          ? Number(f.early_bird_ticket_price)
          : null,
    });
  }
  const userMap = new Map<
    string,
    { name: string | null; email: string | null }
  >();
  for (const u of (usersRes.data ?? []) as Array<{
    id: string;
    name: string | null;
    email: string | null;
  }>) {
    userMap.set(u.id, { name: u.name, email: u.email });
  }

  return rows.map<PendingRegistrationOption>((r) => {
    const prices = formPrices.get(r.registration_form_id);
    const unit =
      r.is_early_bird && prices?.early != null ? prices.early : prices?.ticket;
    return {
      id: r.id,
      user_id: r.user_id,
      member_name: userMap.get(r.user_id)?.name ?? null,
      member_email: userMap.get(r.user_id)?.email ?? null,
      is_early_bird: r.is_early_bird,
      unit_price: unit ?? 0,
    };
  });
}

// ============================================================================
// Submit (officer)
// ============================================================================

export async function submitBulkPayment(
  input: SubmitBulkPaymentInput,
): Promise<ActionResult<{ id: string }>> {
  const parsed = submitBulkPaymentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid payment input.",
    };
  }

  const info = await requireUser();
  const { clubId } = await getActiveClubInfo();
  if (!clubId) return { ok: false, error: "No active club selected." };
  if (!(await isClubOfficerOf(info.user.id, clubId))) {
    return { ok: false, error: "Forbidden: not a club officer." };
  }

  const admin = createSupabaseAdminClient();
  const paidAtUtc = fromZonedTime(
    parsed.data.paid_at,
    DISTRICT_TIMEZONE,
  ).toISOString();

  const { data: rpcResult, error: rpcError } = await admin.rpc(
    "submit_bulk_payment",
    {
      p_event_id: parsed.data.event_id,
      p_club_id: clubId,
      p_registration_ids: parsed.data.registration_ids,
      p_amount: Number(parsed.data.amount),
      p_currency: "LKR",
      p_proof_url: parsed.data.proof_path,
      p_method: parsed.data.method,
      p_reference: parsed.data.reference,
      p_paid_at: paidAtUtc,
      p_notes: parsed.data.notes ?? null,
      p_payer: info.user.id,
      p_tolerance: PAYMENT_TOLERANCE_LKR,
    },
  );

  if (rpcError) {
    return { ok: false, error: friendlyRpcError(rpcError.message) };
  }

  const transactionId =
    typeof rpcResult === "string" ? rpcResult : (rpcResult as { id?: string })?.id;
  if (!transactionId) {
    return { ok: false, error: "Server didn't return a transaction id." };
  }

  // Confirmation email to the payer.
  try {
    await enqueueEmail({
      type: "payment_submitted",
      transactionId,
    });
  } catch (error) {
    console.warn("[payments] enqueue submit email failed", {
      transactionId,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  revalidatePath("/dashboard/club/payments");
  revalidatePath("/dashboard/district/payments");
  revalidatePath(`/dashboard/district/events/${parsed.data.event_id}`);

  await logAudit(info.user.id, "payment.submit", "payment", transactionId, {
    event_id: parsed.data.event_id,
    club_id: clubId,
    amount: parsed.data.amount,
    registration_count: parsed.data.registration_ids.length,
  });

  return { ok: true, data: { id: transactionId } };
}

// ============================================================================
// Verify / reject (district)
// ============================================================================

export async function verifyPayment(
  input: VerifyPaymentInput,
): Promise<ActionResult> {
  const parsed = verifyPaymentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input." };

  const info = await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();

  const { error } = await admin.rpc("verify_payment", {
    p_transaction_id: parsed.data.transaction_id,
    p_verifier: info.user.id,
  });

  if (error) return { ok: false, error: friendlyRpcError(error.message) };

  try {
    await enqueueEmail({
      type: "payment_verified",
      transactionId: parsed.data.transaction_id,
    });
  } catch (error) {
    console.warn("[payments] enqueue verify email failed", {
      transactionId: parsed.data.transaction_id,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  revalidatePath("/dashboard/district/payments");
  revalidatePath(`/dashboard/district/payments/${parsed.data.transaction_id}`);
  revalidatePath("/dashboard/club/payments");

  await logAudit(info.user.id, "payment.verify", "payment", parsed.data.transaction_id);

  return { ok: true, data: undefined };
}

export async function rejectPayment(
  input: RejectPaymentInput,
): Promise<ActionResult> {
  const parsed = rejectPaymentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }

  const info = await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();

  const { error } = await admin.rpc("reject_payment", {
    p_transaction_id: parsed.data.transaction_id,
    p_verifier: info.user.id,
    p_reason: parsed.data.reason,
  });

  if (error) return { ok: false, error: friendlyRpcError(error.message) };

  try {
    await enqueueEmail({
      type: "payment_rejected",
      transactionId: parsed.data.transaction_id,
      reason: parsed.data.reason,
    });
  } catch (error) {
    console.warn("[payments] enqueue reject email failed", {
      transactionId: parsed.data.transaction_id,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  revalidatePath("/dashboard/district/payments");
  revalidatePath(`/dashboard/district/payments/${parsed.data.transaction_id}`);
  revalidatePath("/dashboard/club/payments");

  await logAudit(info.user.id, "payment.reject", "payment", parsed.data.transaction_id, {
    reason: parsed.data.reason,
  });

  return { ok: true, data: undefined };
}

// ============================================================================
// Listings
// ============================================================================

export type PaymentFilters = {
  status?: PaymentStatus | "all";
  eventId?: string;
  clubId?: string;
  search?: string;
};

export async function listPaymentsForActiveClub(
  filters: PaymentFilters = {},
): Promise<PaymentRow[]> {
  const { clubId } = await getActiveClubInfo();
  if (!clubId) return [];
  return listPaymentsImpl({ ...filters, clubId });
}

export async function listAllPayments(
  filters: PaymentFilters = {},
): Promise<PaymentRow[]> {
  await requireDistrictOfficer();
  return listPaymentsImpl(filters);
}

async function listPaymentsImpl(filters: PaymentFilters): Promise<PaymentRow[]> {
  const admin = createSupabaseAdminClient();

  let query = admin
    .from("payment_transactions")
    .select(
      "id, event_id, club_id, payer_id, amount, currency, status, details, created_at",
    )
    .order("created_at", { ascending: false });

  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters.eventId) query = query.eq("event_id", filters.eventId);
  if (filters.clubId) query = query.eq("club_id", filters.clubId);

  const { data, error } = await query;
  if (error) {
    console.warn("[payments] list failed", error.message);
    return [];
  }

  const rows =
    (data ?? []) as Array<{
      id: string;
      event_id: string;
      club_id: string | null;
      payer_id: string | null;
      amount: string | number;
      currency: string | null;
      status: PaymentStatus;
      details: Record<string, unknown> | null;
      created_at: string;
    }>;
  if (rows.length === 0) return [];

  const eventIds = Array.from(new Set(rows.map((r) => r.event_id)));
  const clubIds = Array.from(
    new Set(rows.map((r) => r.club_id).filter((id): id is string => !!id)),
  );
  const payerIds = Array.from(
    new Set(rows.map((r) => r.payer_id).filter((id): id is string => !!id)),
  );

  const [eventsRes, clubsRes, payersRes] = await Promise.all([
    admin.from("district_events").select("id, name").in("id", eventIds),
    clubIds.length > 0
      ? admin.from("club_profiles").select("id, name").in("id", clubIds)
      : Promise.resolve({ data: [], error: null }),
    payerIds.length > 0
      ? admin
          .from("user_profiles")
          .select("id, name, email")
          .in("id", payerIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const eventName = new Map<string, string>();
  for (const e of (eventsRes.data ?? []) as Array<{ id: string; name: string }>) {
    eventName.set(e.id, e.name);
  }
  const clubName = new Map<string, string>();
  for (const c of (clubsRes.data ?? []) as Array<{ id: string; name: string }>) {
    clubName.set(c.id, c.name);
  }
  const payerMap = new Map<
    string,
    { name: string | null; email: string | null }
  >();
  for (const p of (payersRes.data ?? []) as Array<{
    id: string;
    name: string | null;
    email: string | null;
  }>) {
    payerMap.set(p.id, { name: p.name, email: p.email });
  }

  let result = rows.map<PaymentRow>((r) => {
    const details = r.details ?? {};
    const regIds = Array.isArray(details.registration_ids)
      ? (details.registration_ids as unknown[])
      : [];
    return {
      id: r.id,
      event_id: r.event_id,
      event_name: eventName.get(r.event_id) ?? "—",
      club_id: r.club_id,
      club_name: r.club_id ? (clubName.get(r.club_id) ?? null) : null,
      payer_id: r.payer_id,
      payer_name: r.payer_id ? (payerMap.get(r.payer_id)?.name ?? null) : null,
      payer_email: r.payer_id ? (payerMap.get(r.payer_id)?.email ?? null) : null,
      amount: String(r.amount),
      currency: r.currency ?? "LKR",
      status: r.status,
      method:
        typeof details.method === "string"
          ? (details.method as PaymentMethod)
          : null,
      reference:
        typeof details.reference === "string"
          ? (details.reference as string)
          : null,
      paid_at:
        typeof details.paid_at === "string" ? (details.paid_at as string) : null,
      registration_count: regIds.length,
      created_at: r.created_at,
    };
  });

  if (filters.search && filters.search.trim() !== "") {
    const q = filters.search.trim().toLowerCase();
    result = result.filter(
      (r) =>
        (r.event_name?.toLowerCase().includes(q) ?? false) ||
        (r.club_name?.toLowerCase().includes(q) ?? false) ||
        (r.payer_name?.toLowerCase().includes(q) ?? false) ||
        (r.payer_email?.toLowerCase().includes(q) ?? false) ||
        (r.reference?.toLowerCase().includes(q) ?? false),
    );
  }

  return result;
}

// ============================================================================
// Detail
// ============================================================================

export async function getPaymentById(
  transactionId: string,
): Promise<PaymentDetail | null> {
  const info = await requireUser();
  const admin = createSupabaseAdminClient();

  const { data: txn, error } = await admin
    .from("payment_transactions")
    .select("*")
    .eq("id", transactionId)
    .maybeSingle();
  if (error || !txn) return null;
  const row = txn as {
    id: string;
    event_id: string;
    club_id: string | null;
    payer_id: string | null;
    amount: string | number;
    currency: string | null;
    proof_url: string | null;
    status: PaymentStatus;
    details: Record<string, unknown> | null;
    verified_at: string | null;
    created_at: string;
  };

  // Authorize: district officer OR club officer of this club.
  const isDistrict = await isDistrictOfficer(info.user.id);
  const isClubExec = row.club_id
    ? await isClubOfficerOf(info.user.id, row.club_id)
    : false;
  if (!isDistrict && !isClubExec) return null;

  const details = row.details ?? {};
  const regIds = Array.isArray(details.registration_ids)
    ? (details.registration_ids as string[])
    : [];

  const [eventRes, clubRes, payerRes, regsRes] = await Promise.all([
    admin
      .from("district_events")
      .select("name")
      .eq("id", row.event_id)
      .maybeSingle(),
    row.club_id
      ? admin
          .from("club_profiles")
          .select("name")
          .eq("id", row.club_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    row.payer_id
      ? admin
          .from("user_profiles")
          .select("name, email")
          .eq("id", row.payer_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    regIds.length > 0
      ? admin
          .from("event_registrations")
          .select("id, user_id, is_early_bird, payment_status")
          .in("id", regIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const event = eventRes.data as { name: string } | null;
  const club = clubRes.data as { name: string } | null;
  const payer = payerRes.data as {
    name: string | null;
    email: string | null;
  } | null;
  const regRows = (regsRes.data ?? []) as Array<{
    id: string;
    user_id: string;
    is_early_bird: boolean;
    payment_status: string;
  }>;

  const memberIds = Array.from(new Set(regRows.map((r) => r.user_id)));
  const { data: members } =
    memberIds.length > 0
      ? await admin
          .from("user_profiles")
          .select("id, name, email")
          .in("id", memberIds)
      : { data: [] };
  const memberMap = new Map<
    string,
    { name: string | null; email: string | null }
  >();
  for (const m of (members ?? []) as Array<{
    id: string;
    name: string | null;
    email: string | null;
  }>) {
    memberMap.set(m.id, { name: m.name, email: m.email });
  }

  return {
    id: row.id,
    event_id: row.event_id,
    event_name: event?.name ?? "—",
    club_id: row.club_id,
    club_name: club?.name ?? null,
    payer_id: row.payer_id,
    payer_name: payer?.name ?? null,
    payer_email: payer?.email ?? null,
    amount: String(row.amount),
    currency: row.currency ?? "LKR",
    status: row.status,
    method:
      typeof details.method === "string"
        ? (details.method as PaymentMethod)
        : null,
    reference:
      typeof details.reference === "string"
        ? (details.reference as string)
        : null,
    paid_at:
      typeof details.paid_at === "string" ? (details.paid_at as string) : null,
    registration_count: regIds.length,
    created_at: row.created_at,
    proof_path: row.proof_url,
    notes: typeof details.notes === "string" ? (details.notes as string) : null,
    rejection_reason:
      typeof details.rejection_reason === "string"
        ? (details.rejection_reason as string)
        : null,
    server_computed_total:
      details.server_computed_total !== undefined
        ? String(details.server_computed_total)
        : null,
    verified_at: row.verified_at,
    registrations: regRows.map((r) => ({
      id: r.id,
      user_id: r.user_id,
      member_name: memberMap.get(r.user_id)?.name ?? null,
      member_email: memberMap.get(r.user_id)?.email ?? null,
      is_early_bird: r.is_early_bird,
      payment_status: r.payment_status,
    })),
  };
}

// ============================================================================
// Proof signed URL — 5-minute TTL per scope.
// ============================================================================

export async function getProofSignedUrl(
  transactionId: string,
): Promise<ActionResult<{ url: string }>> {
  const info = await requireUser();
  const admin = createSupabaseAdminClient();

  const { data: txn, error } = await admin
    .from("payment_transactions")
    .select("club_id, proof_url")
    .eq("id", transactionId)
    .maybeSingle();
  if (error || !txn) {
    return { ok: false, error: "Transaction not found." };
  }
  const row = txn as { club_id: string | null; proof_url: string | null };

  // Authorize: district officer OR club officer of the same club.
  const isDistrict = await isDistrictOfficer(info.user.id);
  const isClubExec = row.club_id
    ? await isClubOfficerOf(info.user.id, row.club_id)
    : false;
  if (!isDistrict && !isClubExec) {
    return { ok: false, error: "Forbidden." };
  }

  if (!row.proof_url) {
    return { ok: false, error: "No proof on file." };
  }

  const { data: signed, error: signError } = await admin.storage
    .from("payment-proofs")
    .createSignedUrl(row.proof_url, 60 * 5);

  if (signError || !signed?.signedUrl) {
    return {
      ok: false,
      error: signError?.message ?? "Could not create signed URL.",
    };
  }

  return { ok: true, data: { url: signed.signedUrl } };
}

// ============================================================================
// Helpers
// ============================================================================

function friendlyRpcError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("total mismatch")) return message;
  if (lower.includes("no longer eligible")) return message;
  if (lower.includes("function") && lower.includes("does not exist")) {
    return "Server function not installed yet. Apply the payment RPCs migration.";
  }
  if (lower.includes("transaction is not in pending state")) {
    return "This transaction has already been processed.";
  }
  return message;
}
