"use server";

import { revalidatePath } from "next/cache";
import { fromZonedTime } from "date-fns-tz";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireDistrictOfficer } from "@/lib/auth/session";
import { cache, invalidate } from "@/lib/redis";
import { logAudit } from "@/lib/audit";
import {
  eventInputSchema,
  registrationFormInputSchema,
  type EventInput,
  type EventStatus,
  type RegistrationFormInput,
} from "@/lib/validators/events";
import type { ActionResult } from "./auth";

// All dates entered by users are Asia/Colombo wall time. Storage is UTC.
const DISTRICT_TIMEZONE = "Asia/Colombo";

const EVENT_CACHE_PREFIX = "event:";

export type EventListFilters = {
  status?: EventStatus | "all";
  webPublish?: "all" | "yes" | "no";
  from?: string; // ISO date
  to?: string; // ISO date
  search?: string;
};

export type EventRow = {
  id: string;
  name: string;
  description: string | null;
  event_date: string;
  event_time: string | null;
  location: string | null;
  organizer: string | null;
  contact_info: string | null;
  banner_url: string | null;
  status: EventStatus;
  web_publish: boolean;
  created_at: string | null;
  updated_at: string | null;
};

export type EventWithCounts = EventRow & {
  registrations_count: number;
};

// ---------- queries ----------

export async function listEvents(
  filters: EventListFilters = {},
): Promise<EventWithCounts[]> {
  await requireDistrictOfficer();

  const cacheKey = `${EVENT_CACHE_PREFIX}list:${stableHash(filters)}`;

  return cache(cacheKey, 60, async () => {
    const admin = createSupabaseAdminClient();
    let query = admin
      .from("district_events")
      .select("*")
      .order("event_date", { ascending: false });

    if (filters.status && filters.status !== "all") {
      query = query.eq("status", filters.status);
    }
    if (filters.webPublish && filters.webPublish !== "all") {
      query = query.eq("web_publish", filters.webPublish === "yes");
    }
    if (filters.from) query = query.gte("event_date", filters.from);
    if (filters.to) query = query.lte("event_date", filters.to);
    if (filters.search && filters.search.trim() !== "") {
      query = query.ilike("name", `%${filters.search.trim()}%`);
    }

    const { data, error } = await query;
    if (error) {
      console.warn("[events] list failed", error.message);
      return [];
    }

    const events = (data ?? []) as unknown as EventRow[];
    if (events.length === 0) return [];

    // One small follow-up query for counts. Cheap because events are
    // typically dozens, not thousands.
    const ids = events.map((e) => e.id);
    const { data: regs } = await admin
      .from("event_registrations")
      .select("event_id")
      .in("event_id", ids);

    const counts = new Map<string, number>();
    for (const r of (regs ?? []) as Array<{ event_id: string }>) {
      counts.set(r.event_id, (counts.get(r.event_id) ?? 0) + 1);
    }

    return events.map<EventWithCounts>((e) => ({
      ...e,
      registrations_count: counts.get(e.id) ?? 0,
    }));
  });
}

export async function getEventById(id: string): Promise<EventRow | null> {
  await requireDistrictOfficer();

  return cache(`${EVENT_CACHE_PREFIX}${id}`, 60, async () => {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("district_events")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.warn("[events] getEventById failed", error.message);
      return null;
    }
    return (data as unknown as EventRow) ?? null;
  });
}

export type RegistrationFormRow = {
  id: string;
  event_id: string;
  form_fields: unknown;
  settings: unknown;
  ticket_price: string;
  early_bird_ticket_price: string | null;
  is_early_bird_open: boolean;
  is_active: boolean;
};

export async function getActiveRegistrationForm(
  eventId: string,
): Promise<RegistrationFormRow | null> {
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("event_registration_forms")
    .select("*")
    .eq("event_id", eventId)
    .order("is_active", { ascending: false })
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) {
    console.warn("[events] getActiveRegistrationForm failed", error.message);
    return null;
  }
  return (data as unknown as RegistrationFormRow) ?? null;
}

// ---------- mutations ----------

export async function createEvent(
  input: EventInput,
): Promise<ActionResult<{ id: string }>> {
  const parsed = eventInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid event input.",
    };
  }

  const info = await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const payload = toDbPayload(parsed.data, info.user.id);

  const { data, error } = await admin
    .from("district_events")
    .insert(payload)
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Could not create event." };
  }

  await invalidate(EVENT_CACHE_PREFIX);
  revalidatePath("/dashboard/district/events");
  if (parsed.data.web_publish) revalidatePath("/events");

  const eventId = (data as { id: string }).id;
  await logAudit(info.user.id, "event.create", "event", eventId, {
    name: parsed.data.name,
    status: parsed.data.status,
    web_publish: parsed.data.web_publish,
  });
  if (parsed.data.status === "published") {
    await logAudit(info.user.id, "event.publish", "event", eventId);
  }

  return { ok: true, data: { id: eventId } };
}

export async function updateEvent(
  id: string,
  input: EventInput,
): Promise<ActionResult> {
  const parsed = eventInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid event input.",
    };
  }

  const info = await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();

  // Detect whether this update flips status to 'published' so we can log a
  // dedicated event.publish audit row in addition to the generic update.
  const { data: prev } = await admin
    .from("district_events")
    .select("status")
    .eq("id", id)
    .maybeSingle();
  const prevStatus = (prev as { status?: string } | null)?.status;

  const payload = toDbPayload(parsed.data);

  const { error } = await admin
    .from("district_events")
    .update(payload)
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  await invalidate(EVENT_CACHE_PREFIX);
  revalidatePath("/dashboard/district/events");
  revalidatePath(`/dashboard/district/events/${id}`);
  if (parsed.data.web_publish) revalidatePath("/events");

  await logAudit(info.user.id, "event.update", "event", id, {
    status: parsed.data.status,
    web_publish: parsed.data.web_publish,
  });
  if (parsed.data.status === "published" && prevStatus !== "published") {
    await logAudit(info.user.id, "event.publish", "event", id);
  }

  return { ok: true, data: undefined };
}

export async function cancelEvent(id: string): Promise<ActionResult> {
  const info = await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("district_events")
    .update({ status: "cancelled" satisfies EventStatus, web_publish: false })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  await invalidate(EVENT_CACHE_PREFIX);
  revalidatePath("/dashboard/district/events");
  revalidatePath(`/dashboard/district/events/${id}`);
  revalidatePath("/events");

  await logAudit(info.user.id, "event.cancel", "event", id);

  return { ok: true, data: undefined };
}

export async function saveRegistrationForm(
  eventId: string,
  input: RegistrationFormInput,
  formId?: string,
): Promise<ActionResult<{ id: string }>> {
  const parsed = registrationFormInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid registration form.",
    };
  }

  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();

  const payload = {
    event_id: eventId,
    form_fields: parsed.data.form_fields,
    settings: parsed.data.settings,
    ticket_price: parsed.data.ticket_price,
    early_bird_ticket_price:
      parsed.data.early_bird_ticket_price &&
      parsed.data.early_bird_ticket_price !== ""
        ? parsed.data.early_bird_ticket_price
        : null,
    is_early_bird_open: parsed.data.is_early_bird_open,
    is_active: parsed.data.is_active,
  };

  let id = formId ?? null;

  if (id) {
    const { error } = await admin
      .from("event_registration_forms")
      .update(payload)
      .eq("id", id);
    if (error) return { ok: false, error: error.message };
  } else {
    const { data, error } = await admin
      .from("event_registration_forms")
      .insert(payload)
      .select("id")
      .single();
    if (error || !data) {
      return { ok: false, error: error?.message ?? "Could not save form." };
    }
    id = (data as { id: string }).id;
  }

  // Only one active form per event — deactivate the rest.
  if (parsed.data.is_active) {
    await admin
      .from("event_registration_forms")
      .update({ is_active: false })
      .eq("event_id", eventId)
      .neq("id", id);
  }

  await invalidate(EVENT_CACHE_PREFIX);
  revalidatePath(`/dashboard/district/events/${eventId}`);
  if (parsed.data.is_active) revalidatePath(`/events/${eventId}`);

  return { ok: true, data: { id } };
}

// ============================================================================
// Public reads (no auth required)
// ============================================================================

export type PublicEventListFilters = {
  scope?: "upcoming" | "past" | "all";
  search?: string;
};

// Events the public site can show: web_publish=true AND status in
// ('published', 'closed'). Cached at event:public:list:{...}.
export async function listPublicEvents(
  filters: PublicEventListFilters = {},
): Promise<EventRow[]> {
  const cacheKey = `${EVENT_CACHE_PREFIX}public:list:${stableHash(filters as Record<string, unknown>)}`;
  return cache(cacheKey, 60, async () => {
    const admin = createSupabaseAdminClient();
    let query = admin
      .from("district_events")
      .select(
        "id, name, description, event_date, event_time, location, organizer, contact_info, banner_url, status, web_publish, created_at, updated_at",
      )
      .eq("web_publish", true)
      .in("status", ["published", "closed"]);

    const nowIso = new Date().toISOString();
    if (filters.scope === "upcoming") {
      query = query.gte("event_date", nowIso).order("event_date", {
        ascending: true,
      });
    } else if (filters.scope === "past") {
      query = query.lt("event_date", nowIso).order("event_date", {
        ascending: false,
      });
    } else {
      query = query.order("event_date", { ascending: false });
    }

    if (filters.search && filters.search.trim() !== "") {
      query = query.ilike("name", `%${filters.search.trim()}%`);
    }

    const { data, error } = await query;
    if (error) {
      console.warn("[events] public list failed", error.message);
      return [];
    }
    return (data ?? []) as unknown as EventRow[];
  });
}

export async function listUpcomingPublicEvents(
  limit = 3,
): Promise<EventRow[]> {
  const cacheKey = `${EVENT_CACHE_PREFIX}public:upcoming:${limit}`;
  return cache(cacheKey, 60, async () => {
    const admin = createSupabaseAdminClient();
    const nowIso = new Date().toISOString();
    const { data, error } = await admin
      .from("district_events")
      .select(
        "id, name, description, event_date, event_time, location, organizer, contact_info, banner_url, status, web_publish, created_at, updated_at",
      )
      .eq("web_publish", true)
      .eq("status", "published")
      .gte("event_date", nowIso)
      .order("event_date", { ascending: true })
      .limit(limit);

    if (error) {
      console.warn("[events] upcoming public failed", error.message);
      return [];
    }
    return (data ?? []) as unknown as EventRow[];
  });
}

// Public event detail. Returns null if the event isn't published or hidden
// from the public site. Includes the active registration form summary so the
// detail page can decide whether to show the "login to register" CTA.
export type PublicEventDetail = EventRow & {
  registration: null | {
    id: string;
    ticket_price: string;
    early_bird_ticket_price: string | null;
    is_early_bird_open: boolean;
    opens_at: string | null;
    closes_at: string | null;
    confirmation_message: string | null;
  };
};

export async function getPublicEventById(
  id: string,
): Promise<PublicEventDetail | null> {
  return cache(`${EVENT_CACHE_PREFIX}public:detail:${id}`, 60, async () => {
    const admin = createSupabaseAdminClient();

    const { data: event } = await admin
      .from("district_events")
      .select(
        "id, name, description, event_date, event_time, location, organizer, contact_info, banner_url, status, web_publish, created_at, updated_at",
      )
      .eq("id", id)
      .eq("web_publish", true)
      .in("status", ["published", "closed"])
      .maybeSingle();
    if (!event) return null;

    const { data: form } = await admin
      .from("event_registration_forms")
      .select(
        "id, ticket_price, early_bird_ticket_price, is_early_bird_open, settings",
      )
      .eq("event_id", id)
      .eq("is_active", true)
      .maybeSingle();

    let registration: PublicEventDetail["registration"] = null;
    if (form) {
      const f = form as {
        id: string;
        ticket_price: string;
        early_bird_ticket_price: string | null;
        is_early_bird_open: boolean;
        settings: Record<string, unknown> | null;
      };
      const settings = f.settings ?? {};
      registration = {
        id: f.id,
        ticket_price: f.ticket_price,
        early_bird_ticket_price: f.early_bird_ticket_price,
        is_early_bird_open: f.is_early_bird_open,
        opens_at:
          typeof settings.opens_at === "string"
            ? (settings.opens_at as string)
            : null,
        closes_at:
          typeof settings.closes_at === "string"
            ? (settings.closes_at as string)
            : null,
        confirmation_message:
          typeof settings.confirmation_message === "string"
            ? (settings.confirmation_message as string)
            : null,
      };
    }

    return {
      ...(event as unknown as EventRow),
      registration,
    };
  });
}

// ---------- helpers ----------

function toDbPayload(
  input: EventInput,
  createdBy?: string,
): Record<string, unknown> {
  const utcEventDate = fromZonedTime(
    input.event_date,
    DISTRICT_TIMEZONE,
  ).toISOString();

  return {
    name: input.name,
    description:
      input.description && input.description !== "" ? input.description : null,
    event_date: utcEventDate,
    event_time:
      input.event_time && input.event_time !== "" ? input.event_time : null,
    location: input.location && input.location !== "" ? input.location : null,
    organizer:
      input.organizer && input.organizer !== "" ? input.organizer : null,
    contact_info:
      input.contact_info && input.contact_info !== ""
        ? input.contact_info
        : null,
    banner_url:
      input.banner_url && input.banner_url !== "" ? input.banner_url : null,
    status: input.status,
    web_publish: input.web_publish,
    ...(createdBy ? { created_by: createdBy } : {}),
  };
}

function stableHash(obj: Record<string, unknown>): string {
  return Object.keys(obj)
    .sort()
    .map((k) => `${k}=${String(obj[k] ?? "")}`)
    .join("&");
}
