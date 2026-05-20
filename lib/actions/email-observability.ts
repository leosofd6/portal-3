"use server";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireDistrictOfficer } from "@/lib/auth/session";

export type EmailSendRow = {
  registration_id: string;
  event_name: string | null;
  member_name: string | null;
  member_email: string | null;
  sent: boolean;
  sent_at: string | null;
  resend_id: string | null;
  created_at: string;
};

// Lists the 50 most-recent event_registrations and surfaces their
// confirmation-email status. Used by the Module 10 observability page.
export async function listRecentEmailSends(): Promise<EmailSendRow[]> {
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();

  const { data, error } = await admin
    .from("event_registrations")
    .select(
      "id, event_id, user_id, confirmation_email_sent, confirmation_email_sent_at, email_metadata, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.warn("[emails] list failed", error.message);
    return [];
  }
  const rows = (data ?? []) as Array<{
    id: string;
    event_id: string;
    user_id: string;
    confirmation_email_sent: boolean | null;
    confirmation_email_sent_at: string | null;
    email_metadata: Record<string, unknown> | null;
    created_at: string;
  }>;
  if (rows.length === 0) return [];

  const eventIds = Array.from(new Set(rows.map((r) => r.event_id)));
  const userIds = Array.from(new Set(rows.map((r) => r.user_id)));

  const [{ data: events }, { data: users }] = await Promise.all([
    admin
      .from("district_events")
      .select("id, name")
      .in("id", eventIds),
    admin
      .from("user_profiles")
      .select("id, name, email")
      .in("id", userIds),
  ]);

  const eventName = new Map<string, string>();
  for (const e of (events ?? []) as Array<{ id: string; name: string }>) {
    eventName.set(e.id, e.name);
  }
  const userMap = new Map<
    string,
    { name: string | null; email: string | null }
  >();
  for (const u of (users ?? []) as Array<{
    id: string;
    name: string | null;
    email: string | null;
  }>) {
    userMap.set(u.id, { name: u.name, email: u.email });
  }

  return rows.map<EmailSendRow>((r) => {
    const meta = r.email_metadata ?? {};
    const resendId =
      typeof meta.id === "string" ? (meta.id as string) : null;
    return {
      registration_id: r.id,
      event_name: eventName.get(r.event_id) ?? null,
      member_name: userMap.get(r.user_id)?.name ?? null,
      member_email: userMap.get(r.user_id)?.email ?? null,
      sent: !!r.confirmation_email_sent,
      sent_at: r.confirmation_email_sent_at,
      resend_id: resendId,
      created_at: r.created_at,
    };
  });
}
