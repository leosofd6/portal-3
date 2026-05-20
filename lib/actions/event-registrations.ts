"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  isClubOfficerOf,
  isDistrictOfficer,
  requireDistrictOfficer,
  requireUser,
} from "@/lib/auth/session";
import { getActiveClubInfo } from "@/lib/auth/active-club";
import { enqueueEmail } from "@/lib/queue";
import { buildSubmissionSchema } from "@/lib/validators/dynamic-form";
import type { RegistrationFormField } from "@/lib/validators/events";
import {
  registerMembersInputSchema,
  type RegisterMembersInput,
  type RegistrationPaymentStatus,
} from "@/lib/validators/registrations";
import type { ActionResult } from "./auth";

// ============================================================================
// Types returned to the UI
// ============================================================================

export type AvailableEvent = {
  id: string;
  name: string;
  event_date: string;
  event_time: string | null;
  location: string | null;
  banner_url: string | null;
  form: {
    id: string;
    form_fields: RegistrationFormField[];
    settings: Record<string, unknown>;
    ticket_price: string;
    early_bird_ticket_price: string | null;
    is_early_bird_open: boolean;
  };
  capacity_taken: number;
};

export type RegistrationListRow = {
  id: string;
  event_id: string;
  event_name: string;
  user_id: string;
  member_name: string | null;
  member_email: string | null;
  club_id: string | null;
  club_name: string | null;
  payment_status: RegistrationPaymentStatus;
  is_early_bird: boolean;
  check_in_time: string | null;
  created_at: string;
  payment_transaction_id: string | null;
};

// ============================================================================
// Queries
// ============================================================================

// List events the active club can register members for: published, with an
// active form. Adds the current count so the UI can show "X seats left".
export async function listAvailableEventsForClub(): Promise<AvailableEvent[]> {
  const { clubId } = await getActiveClubInfo();
  if (!clubId) return [];

  const admin = createSupabaseAdminClient();
  const nowIso = new Date().toISOString();

  const { data: events, error } = await admin
    .from("district_events")
    .select("id, name, event_date, event_time, location, banner_url")
    .eq("status", "published")
    .gte("event_date", nowIso)
    .order("event_date", { ascending: true });

  if (error) {
    console.warn("[event-registrations] listAvailable failed", error.message);
    return [];
  }

  const eventRows =
    (events as Array<{
      id: string;
      name: string;
      event_date: string;
      event_time: string | null;
      location: string | null;
      banner_url: string | null;
    }> | null) ?? [];
  if (eventRows.length === 0) return [];

  const ids = eventRows.map((e) => e.id);

  const [{ data: forms }, { data: regs }] = await Promise.all([
    admin
      .from("event_registration_forms")
      .select(
        "id, event_id, form_fields, settings, ticket_price, early_bird_ticket_price, is_early_bird_open",
      )
      .in("event_id", ids)
      .eq("is_active", true),
    admin
      .from("event_registrations")
      .select("event_id")
      .in("event_id", ids),
  ]);

  const formByEvent = new Map<string, AvailableEvent["form"]>();
  for (const f of (forms ?? []) as Array<{
    id: string;
    event_id: string;
    form_fields: unknown;
    settings: unknown;
    ticket_price: string;
    early_bird_ticket_price: string | null;
    is_early_bird_open: boolean;
  }>) {
    formByEvent.set(f.event_id, {
      id: f.id,
      form_fields: Array.isArray(f.form_fields)
        ? (f.form_fields as RegistrationFormField[])
        : [],
      settings:
        f.settings && typeof f.settings === "object"
          ? (f.settings as Record<string, unknown>)
          : {},
      ticket_price: f.ticket_price,
      early_bird_ticket_price: f.early_bird_ticket_price,
      is_early_bird_open: f.is_early_bird_open,
    });
  }

  const countsByEvent = new Map<string, number>();
  for (const r of (regs ?? []) as Array<{ event_id: string }>) {
    countsByEvent.set(r.event_id, (countsByEvent.get(r.event_id) ?? 0) + 1);
  }

  return eventRows
    .filter((e) => formByEvent.has(e.id))
    .map((e) => ({
      ...e,
      form: formByEvent.get(e.id) as AvailableEvent["form"],
      capacity_taken: countsByEvent.get(e.id) ?? 0,
    }));
}

// Load one event + active form + this club's existing registrations
// for the wizard step 1.
export async function getEventForRegistration(eventId: string): Promise<{
  event: {
    id: string;
    name: string;
    event_date: string;
    event_time: string | null;
    location: string | null;
    banner_url: string | null;
    description: string | null;
  };
  form: AvailableEvent["form"];
  alreadyRegisteredIds: string[];
  totalRegistrationsForEvent: number;
  totalRegistrationsForClub: number;
} | null> {
  const { clubId } = await getActiveClubInfo();
  if (!clubId) return null;

  const admin = createSupabaseAdminClient();
  const { data: event } = await admin
    .from("district_events")
    .select(
      "id, name, event_date, event_time, location, banner_url, description, status",
    )
    .eq("id", eventId)
    .maybeSingle();

  if (!event) return null;
  if ((event as { status: string }).status !== "published") return null;

  const { data: form } = await admin
    .from("event_registration_forms")
    .select(
      "id, form_fields, settings, ticket_price, early_bird_ticket_price, is_early_bird_open",
    )
    .eq("event_id", eventId)
    .eq("is_active", true)
    .maybeSingle();

  if (!form) return null;

  const [{ data: existing }, { data: allEvent }] = await Promise.all([
    admin
      .from("event_registrations")
      .select("user_id")
      .eq("event_id", eventId),
    admin
      .from("event_registrations")
      .select("club_id")
      .eq("event_id", eventId),
  ]);

  const allRows = (existing ?? []) as Array<{ user_id: string }>;
  const allClubRows = (allEvent ?? []) as Array<{ club_id: string | null }>;
  const alreadyRegisteredIds = allRows.map((r) => r.user_id);
  const totalRegistrationsForClub = allClubRows.filter(
    (r) => r.club_id === clubId,
  ).length;

  const eventRow = event as {
    id: string;
    name: string;
    event_date: string;
    event_time: string | null;
    location: string | null;
    banner_url: string | null;
    description: string | null;
  };
  const formRow = form as {
    id: string;
    form_fields: unknown;
    settings: unknown;
    ticket_price: string;
    early_bird_ticket_price: string | null;
    is_early_bird_open: boolean;
  };

  return {
    event: {
      id: eventRow.id,
      name: eventRow.name,
      event_date: eventRow.event_date,
      event_time: eventRow.event_time,
      location: eventRow.location,
      banner_url: eventRow.banner_url,
      description: eventRow.description,
    },
    form: {
      id: formRow.id,
      form_fields: Array.isArray(formRow.form_fields)
        ? (formRow.form_fields as RegistrationFormField[])
        : [],
      settings:
        formRow.settings && typeof formRow.settings === "object"
          ? (formRow.settings as Record<string, unknown>)
          : {},
      ticket_price: formRow.ticket_price,
      early_bird_ticket_price: formRow.early_bird_ticket_price,
      is_early_bird_open: formRow.is_early_bird_open,
    },
    alreadyRegisteredIds,
    totalRegistrationsForEvent: allRows.length,
    totalRegistrationsForClub,
  };
}

export type RegistrationFilters = {
  eventId?: string;
  clubId?: string;
  paymentStatus?: RegistrationPaymentStatus | "all";
  checkedIn?: "all" | "yes" | "no";
  search?: string;
};

// Lists registrations the active club owns, used in the club officer's
// registrations dashboard.
export async function listRegistrationsForActiveClub(
  filters: RegistrationFilters = {},
): Promise<RegistrationListRow[]> {
  const { clubId } = await getActiveClubInfo();
  if (!clubId) return [];
  return listRegistrationsImpl({ ...filters, clubId });
}

// Lists registrations across all clubs (district view). Optionally scoped to
// a single event.
export async function listAllRegistrations(
  filters: RegistrationFilters = {},
): Promise<RegistrationListRow[]> {
  await requireDistrictOfficer();
  return listRegistrationsImpl(filters);
}

async function listRegistrationsImpl(
  filters: RegistrationFilters,
): Promise<RegistrationListRow[]> {
  const admin = createSupabaseAdminClient();

  let query = admin
    .from("event_registrations")
    .select(
      "id, event_id, user_id, club_id, payment_status, is_early_bird, check_in_time, created_at, payment_transaction_id",
    )
    .order("created_at", { ascending: false });

  if (filters.eventId) query = query.eq("event_id", filters.eventId);
  if (filters.clubId) query = query.eq("club_id", filters.clubId);
  if (filters.paymentStatus && filters.paymentStatus !== "all") {
    query = query.eq("payment_status", filters.paymentStatus);
  }
  if (filters.checkedIn === "yes") query = query.not("check_in_time", "is", null);
  if (filters.checkedIn === "no") query = query.is("check_in_time", null);

  const { data, error } = await query;
  if (error) {
    console.warn("[event-registrations] list failed", error.message);
    return [];
  }

  const rows = (data ?? []) as Array<{
    id: string;
    event_id: string;
    user_id: string;
    club_id: string | null;
    payment_status: RegistrationPaymentStatus;
    is_early_bird: boolean;
    check_in_time: string | null;
    created_at: string;
    payment_transaction_id: string | null;
  }>;
  if (rows.length === 0) return [];

  const eventIds = Array.from(new Set(rows.map((r) => r.event_id)));
  const userIds = Array.from(new Set(rows.map((r) => r.user_id)));
  const clubIds = Array.from(
    new Set(rows.map((r) => r.club_id).filter((id): id is string => Boolean(id))),
  );

  const [eventsRes, usersRes, clubsRes] = await Promise.all([
    admin
      .from("district_events")
      .select("id, name")
      .in("id", eventIds),
    admin
      .from("user_profiles")
      .select("id, name, email")
      .in("id", userIds),
    clubIds.length > 0
      ? admin.from("club_profiles").select("id, name").in("id", clubIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const eventName = new Map<string, string>();
  for (const e of (eventsRes.data ?? []) as Array<{ id: string; name: string }>) {
    eventName.set(e.id, e.name);
  }
  const user = new Map<
    string,
    { name: string | null; email: string | null }
  >();
  for (const u of (usersRes.data ?? []) as Array<{
    id: string;
    name: string | null;
    email: string | null;
  }>) {
    user.set(u.id, { name: u.name, email: u.email });
  }
  const clubName = new Map<string, string>();
  for (const c of (clubsRes.data ?? []) as Array<{ id: string; name: string }>) {
    clubName.set(c.id, c.name);
  }

  let result = rows.map<RegistrationListRow>((r) => ({
    id: r.id,
    event_id: r.event_id,
    event_name: eventName.get(r.event_id) ?? "—",
    user_id: r.user_id,
    member_name: user.get(r.user_id)?.name ?? null,
    member_email: user.get(r.user_id)?.email ?? null,
    club_id: r.club_id,
    club_name: r.club_id ? (clubName.get(r.club_id) ?? null) : null,
    payment_status: r.payment_status,
    is_early_bird: r.is_early_bird,
    check_in_time: r.check_in_time,
    created_at: r.created_at,
    payment_transaction_id: r.payment_transaction_id,
  }));

  if (filters.search && filters.search.trim() !== "") {
    const q = filters.search.trim().toLowerCase();
    result = result.filter(
      (r) =>
        (r.member_name?.toLowerCase().includes(q) ?? false) ||
        (r.member_email?.toLowerCase().includes(q) ?? false) ||
        (r.event_name?.toLowerCase().includes(q) ?? false) ||
        (r.club_name?.toLowerCase().includes(q) ?? false),
    );
  }

  return result;
}

// ============================================================================
// Mutations
// ============================================================================

export async function registerMembersForEvent(
  input: RegisterMembersInput,
): Promise<
  ActionResult<{
    inserted: Array<{ id: string; user_id: string }>;
    skipped: number;
  }>
> {
  const parsed = registerMembersInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid registration input.",
    };
  }

  const info = await requireUser();
  const { clubId } = await getActiveClubInfo();
  if (!clubId) return { ok: false, error: "No active club selected." };
  if (!(await isClubOfficerOf(info.user.id, clubId))) {
    return { ok: false, error: "Forbidden: not a club officer." };
  }

  const admin = createSupabaseAdminClient();

  // 1. Load the form so we can validate per-member submissions against
  //    its dynamic Zod schema, and pin is_early_bird at submit time.
  const { data: formRow, error: formError } = await admin
    .from("event_registration_forms")
    .select("id, event_id, form_fields, is_early_bird_open, is_active")
    .eq("id", parsed.data.registration_form_id)
    .maybeSingle();
  if (formError || !formRow) {
    return { ok: false, error: "Registration form not found." };
  }
  const form = formRow as {
    id: string;
    event_id: string;
    form_fields: unknown;
    is_early_bird_open: boolean;
    is_active: boolean;
  };
  if (form.event_id !== parsed.data.event_id || !form.is_active) {
    return {
      ok: false,
      error: "That registration form isn't active for this event.",
    };
  }

  const fields = Array.isArray(form.form_fields)
    ? (form.form_fields as RegistrationFormField[])
    : [];
  const submissionSchema = buildSubmissionSchema(fields);

  // 2. Validate submissions client gave us.
  //    In 'shared' mode we expect a single '_shared' entry; in 'per_member'
  //    mode we expect one entry per selected member.
  const normalized: Record<string, Record<string, unknown>> = {};

  if (parsed.data.mode === "shared") {
    const shared = parsed.data.submissions["_shared"];
    if (!shared) {
      return { ok: false, error: "Missing shared form submission." };
    }
    const check = submissionSchema.safeParse(shared);
    if (!check.success) {
      return {
        ok: false,
        error: `Form: ${check.error.issues[0]?.message ?? "invalid"}`,
      };
    }
    normalized["_shared"] = check.data as Record<string, unknown>;
  } else {
    for (const memberId of parsed.data.member_ids) {
      const sub = parsed.data.submissions[memberId];
      if (!sub) {
        return {
          ok: false,
          error: `Missing form submission for one of the members.`,
        };
      }
      const check = submissionSchema.safeParse(sub);
      if (!check.success) {
        return {
          ok: false,
          error: `Form (member ${memberId.slice(0, 8)}): ${check.error.issues[0]?.message ?? "invalid"}`,
        };
      }
      normalized[memberId] = check.data as Record<string, unknown>;
    }
  }

  // 3. Capture user_agent + ip from the request for the audit trail.
  const h = await headers();
  const userAgent = h.get("user-agent") ?? "";
  const ipAddress =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    "";

  // 4. RPC: advisory lock + capacity checks + bulk insert + idempotency.
  const { data: rpcResult, error: rpcError } = await admin.rpc(
    "register_members_for_event",
    {
      p_event_id: parsed.data.event_id,
      p_club_id: clubId,
      p_form_id: parsed.data.registration_form_id,
      p_member_ids: parsed.data.member_ids,
      p_submissions: normalized,
      p_is_early_bird: form.is_early_bird_open,
      p_actor: info.user.id,
      p_user_agent: userAgent,
      p_ip_address: ipAddress,
    },
  );

  if (rpcError) {
    return { ok: false, error: friendlyRpcError(rpcError.message) };
  }

  const inserted = (rpcResult ?? []) as Array<{ id: string; user_id: string }>;
  const skipped = parsed.data.member_ids.length - inserted.length;

  // 5. Enqueue a confirmation email per inserted registration.
  for (const row of inserted) {
    try {
      await enqueueEmail({
        type: "registration_confirmation",
        registrationId: row.id,
      });
    } catch (error) {
      // Don't fail the whole batch if a single enqueue fails; surface in logs.
      console.warn("[event-registrations] enqueue failed", {
        id: row.id,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  revalidatePath("/dashboard/club/registrations");
  revalidatePath(`/dashboard/club/events/${parsed.data.event_id}/register`);
  revalidatePath(`/dashboard/district/events/${parsed.data.event_id}`);

  return { ok: true, data: { inserted, skipped } };
}

export async function cancelRegistration(
  registrationId: string,
): Promise<ActionResult> {
  const info = await requireUser();
  const admin = createSupabaseAdminClient();

  const { data: row, error } = await admin
    .from("event_registrations")
    .select("id, event_id, club_id, payment_status")
    .eq("id", registrationId)
    .maybeSingle();
  if (error || !row) {
    return { ok: false, error: "Registration not found." };
  }
  const reg = row as {
    id: string;
    event_id: string;
    club_id: string | null;
    payment_status: RegistrationPaymentStatus;
  };

  const isDistrict = await isDistrictOfficer(info.user.id);
  const isClubExec = reg.club_id
    ? await isClubOfficerOf(info.user.id, reg.club_id)
    : false;
  if (!isDistrict && !isClubExec) {
    return { ok: false, error: "Forbidden." };
  }

  // Club officers can only cancel pending registrations — anything past
  // 'submitted' is tied to a payment proof and must go through the district.
  if (!isDistrict && reg.payment_status !== "pending") {
    return {
      ok: false,
      error: "Only pending registrations can be cancelled by club officers.",
    };
  }

  const { error: delError } = await admin
    .from("event_registrations")
    .delete()
    .eq("id", registrationId);
  if (delError) return { ok: false, error: delError.message };

  revalidatePath("/dashboard/club/registrations");
  revalidatePath(`/dashboard/district/events/${reg.event_id}`);
  return { ok: true, data: undefined };
}

export async function checkInRegistration(
  registrationId: string,
): Promise<ActionResult> {
  const info = await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();

  const { error } = await admin
    .from("event_registrations")
    .update({
      check_in_time: new Date().toISOString(),
      checked_in_by: info.user.id,
    })
    .eq("id", registrationId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/dashboard/district");
  return { ok: true, data: undefined };
}

export async function uncheckInRegistration(
  registrationId: string,
): Promise<ActionResult> {
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();

  const { error } = await admin
    .from("event_registrations")
    .update({ check_in_time: null, checked_in_by: null })
    .eq("id", registrationId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/dashboard/district");
  return { ok: true, data: undefined };
}

// ============================================================================
// Helpers
// ============================================================================

function friendlyRpcError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("capacity exceeded")) return message;
  if (lower.includes("per-club limit")) return message;
  if (lower.includes("active registration form not found")) {
    return "This event's registration form isn't active.";
  }
  if (lower.includes("function") && lower.includes("does not exist")) {
    return "Server function not installed yet. Apply the register_members_for_event migration.";
  }
  return message;
}
