"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireDistrictOfficer, requireUser } from "@/lib/auth/session";
import { cache, invalidate } from "@/lib/redis";
import { logAudit } from "@/lib/audit";
import {
  assignExecutiveSchema,
  clubInputSchema,
  type AssignExecutiveInput,
  type ClubInput,
} from "@/lib/validators/clubs";
import type { ActionResult } from "./auth";

const CLUB_CACHE_PREFIX = "club:";

export type ClubRow = {
  id: string;
  name: string;
  slug: string;
  club_logo: string | null;
  banner_url: string | null;
  chartered: number | null;
  zone: string | null;
  region: string | null;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
};

export type ClubWithCount = ClubRow & {
  member_count: number;
};

export type ClubExecutive = {
  id: string;
  club_id: string;
  user_id: string;
  role: string | null;
  leo_role: string | null;
  created_at: string | null;
  user: {
    id: string;
    name: string | null;
    email: string | null;
    avatar_url: string | null;
    mylci_id: string | null;
  } | null;
};

export type UserSearchHit = {
  id: string;
  name: string | null;
  email: string | null;
  nic: string | null;
  mylci_id: string | null;
};

// ---------- queries ----------

export async function listClubs(): Promise<ClubWithCount[]> {
  await requireDistrictOfficer();

  return cache(`${CLUB_CACHE_PREFIX}list`, 60, async () => {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("club_profiles")
      .select("*")
      .order("name", { ascending: true });

    if (error) {
      console.warn("[clubs] list failed", error.message);
      return [];
    }

    const clubs = (data ?? []) as unknown as ClubRow[];
    if (clubs.length === 0) return [];

    const ids = clubs.map((c) => c.id);
    const { data: profiles } = await admin
      .from("user_profiles")
      .select("club_id")
      .in("club_id", ids);

    const counts = new Map<string, number>();
    for (const row of (profiles ?? []) as Array<{ club_id: string }>) {
      counts.set(row.club_id, (counts.get(row.club_id) ?? 0) + 1);
    }

    return clubs.map((c) => ({
      ...c,
      member_count: counts.get(c.id) ?? 0,
    }));
  });
}

export async function getClubById(id: string): Promise<ClubRow | null> {
  await requireUser();
  return cache(`${CLUB_CACHE_PREFIX}${id}`, 120, async () => {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("club_profiles")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) {
      console.warn("[clubs] getClubById failed", error.message);
      return null;
    }
    return (data as unknown as ClubRow) ?? null;
  });
}

export async function listClubExecutives(
  clubId: string,
): Promise<ClubExecutive[]> {
  await requireUser();
  const admin = createSupabaseAdminClient();

  const { data: execs, error } = await admin
    .from("club_executives")
    .select("*")
    .eq("club_id", clubId)
    .order("created_at", { ascending: false });

  if (error) {
    console.warn("[clubs] listClubExecutives failed", error.message);
    return [];
  }

  const rows = (execs ?? []) as unknown as Array<{
    id: string;
    club_id: string;
    user_id: string;
    role: string | null;
    leo_role: string | null;
    created_at: string | null;
  }>;
  if (rows.length === 0) return [];

  const userIds = Array.from(new Set(rows.map((r) => r.user_id)));
  const { data: users } = await admin
    .from("user_profiles")
    .select("id, name, email, avatar_url, mylci_id")
    .in("id", userIds);

  const userMap = new Map<string, ClubExecutive["user"]>();
  for (const u of (users ?? []) as Array<NonNullable<ClubExecutive["user"]>>) {
    userMap.set(u.id, u);
  }

  return rows.map((row) => ({ ...row, user: userMap.get(row.user_id) ?? null }));
}

export async function searchUserProfiles(
  query: string,
  limit = 8,
): Promise<UserSearchHit[]> {
  await requireDistrictOfficer();
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const admin = createSupabaseAdminClient();
  const pattern = `%${trimmed}%`;

  const { data, error } = await admin
    .from("user_profiles")
    .select("id, name, email, nic, mylci_id")
    .or(
      `name.ilike.${pattern},email.ilike.${pattern},nic.ilike.${pattern},mylci_id.ilike.${pattern}`,
    )
    .limit(limit);

  if (error) {
    console.warn("[clubs] searchUserProfiles failed", error.message);
    return [];
  }
  return (data ?? []) as unknown as UserSearchHit[];
}

// ---------- mutations ----------

export async function createClub(
  input: ClubInput,
): Promise<ActionResult<{ id: string; slug: string }>> {
  const parsed = clubInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid club input.",
    };
  }

  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();

  const { data, error } = await admin
    .from("club_profiles")
    .insert(toDbPayload(parsed.data))
    .select("id, slug")
    .single();

  if (error || !data) {
    if (error?.message.toLowerCase().includes("duplicate")) {
      return { ok: false, error: "A club with that slug already exists." };
    }
    return { ok: false, error: error?.message ?? "Could not create club." };
  }

  await invalidate(CLUB_CACHE_PREFIX);
  revalidatePath("/dashboard/district/clubs");
  revalidatePath("/clubs");

  return {
    ok: true,
    data: { id: (data as { id: string }).id, slug: (data as { slug: string }).slug },
  };
}

export async function updateClub(
  id: string,
  input: ClubInput,
): Promise<ActionResult> {
  const parsed = clubInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid club input.",
    };
  }

  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();

  const { error } = await admin
    .from("club_profiles")
    .update(toDbPayload(parsed.data))
    .eq("id", id);

  if (error) {
    if (error.message.toLowerCase().includes("duplicate")) {
      return { ok: false, error: "A club with that slug already exists." };
    }
    return { ok: false, error: error.message };
  }

  await invalidate(CLUB_CACHE_PREFIX);
  revalidatePath("/dashboard/district/clubs");
  revalidatePath(`/dashboard/district/clubs/${id}`);
  revalidatePath(`/clubs/${parsed.data.slug}`);

  return { ok: true, data: undefined };
}

export async function assignExecutive(
  input: AssignExecutiveInput,
): Promise<ActionResult<{ id: string }>> {
  const parsed = assignExecutiveSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid assignment.",
    };
  }

  const info = await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();

  const { data, error } = await admin
    .from("club_executives")
    .insert({
      club_id: parsed.data.club_id,
      user_id: parsed.data.user_id,
      role: parsed.data.role,
      leo_role: parsed.data.leo_role,
      created_by: info.user.id,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "Could not assign executive.",
    };
  }

  await invalidate(CLUB_CACHE_PREFIX);
  revalidatePath(`/dashboard/district/clubs/${parsed.data.club_id}`);

  const executiveId = (data as { id: string }).id;
  await logAudit(info.user.id, "executive.assign", "executive", executiveId, {
    club_id: parsed.data.club_id,
    user_id: parsed.data.user_id,
    leo_role: parsed.data.leo_role,
  });

  return { ok: true, data: { id: executiveId } };
}

export async function removeExecutive(
  rowId: string,
  clubId: string,
): Promise<ActionResult> {
  const info = await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();

  const { error } = await admin
    .from("club_executives")
    .delete()
    .eq("id", rowId);

  if (error) return { ok: false, error: error.message };

  await invalidate(CLUB_CACHE_PREFIX);
  revalidatePath(`/dashboard/district/clubs/${clubId}`);

  await logAudit(info.user.id, "executive.remove", "executive", rowId, {
    club_id: clubId,
  });

  return { ok: true, data: undefined };
}

// ============================================================================
// Public reads (no auth required)
// ============================================================================

export async function listPublicClubs(): Promise<ClubWithCount[]> {
  return cache(`${CLUB_CACHE_PREFIX}public:list`, 60, async () => {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("club_profiles")
      .select("*")
      .eq("is_active", true)
      .order("name", { ascending: true });
    if (error) {
      console.warn("[clubs] public list failed", error.message);
      return [];
    }
    const clubs = (data ?? []) as unknown as ClubRow[];
    if (clubs.length === 0) return [];

    const ids = clubs.map((c) => c.id);
    const { data: profiles } = await admin
      .from("user_profiles")
      .select("club_id")
      .in("club_id", ids);

    const counts = new Map<string, number>();
    for (const row of (profiles ?? []) as Array<{ club_id: string }>) {
      counts.set(row.club_id, (counts.get(row.club_id) ?? 0) + 1);
    }
    return clubs.map((c) => ({ ...c, member_count: counts.get(c.id) ?? 0 }));
  });
}

export type PublicClubDetail = {
  club: ClubRow;
  member_count: number;
  executives: Array<{
    id: string;
    role: string | null;
    leo_role: string | null;
    user: {
      name: string | null;
      avatar_url: string | null;
    } | null;
  }>;
  // Just a count, never the member names — public privacy guarantee.
  registrations_count: number;
};

export async function getPublicClubBySlug(
  slug: string,
): Promise<PublicClubDetail | null> {
  return cache(`${CLUB_CACHE_PREFIX}public:slug:${slug}`, 60, async () => {
    const admin = createSupabaseAdminClient();
    const { data: club } = await admin
      .from("club_profiles")
      .select("*")
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle();
    if (!club) return null;

    const clubRow = club as unknown as ClubRow;

    const [{ data: execs }, { data: members }, { data: regs }] =
      await Promise.all([
        admin
          .from("club_executives")
          .select("id, user_id, role, leo_role, created_at")
          .eq("club_id", clubRow.id)
          .order("created_at", { ascending: false }),
        admin
          .from("user_profiles")
          .select("id")
          .eq("club_id", clubRow.id),
        admin
          .from("event_registrations")
          .select("id")
          .eq("club_id", clubRow.id),
      ]);

    const execRows = (execs ?? []) as Array<{
      id: string;
      user_id: string;
      role: string | null;
      leo_role: string | null;
      created_at: string | null;
    }>;
    const memberCount = ((members ?? []) as Array<{ id: string }>).length;
    const registrationsCount = ((regs ?? []) as Array<{ id: string }>).length;

    // Hydrate exec user profiles. We only expose name + avatar_url publicly —
    // never email, NIC or MyLCI for executives.
    const userIds = Array.from(new Set(execRows.map((r) => r.user_id)));
    const userMap = new Map<
      string,
      { name: string | null; avatar_url: string | null }
    >();
    if (userIds.length > 0) {
      const { data: users } = await admin
        .from("user_profiles")
        .select("id, name, avatar_url")
        .in("id", userIds);
      for (const u of (users ?? []) as Array<{
        id: string;
        name: string | null;
        avatar_url: string | null;
      }>) {
        userMap.set(u.id, { name: u.name, avatar_url: u.avatar_url });
      }
    }

    return {
      club: clubRow,
      member_count: memberCount,
      executives: execRows.map((e) => ({
        id: e.id,
        role: e.role,
        leo_role: e.leo_role,
        user: userMap.get(e.user_id) ?? null,
      })),
      registrations_count: registrationsCount,
    };
  });
}

// ---------- helpers ----------

function toDbPayload(input: ClubInput): Record<string, unknown> {
  return {
    name: input.name,
    slug: input.slug,
    club_logo:
      input.club_logo && input.club_logo !== "" ? input.club_logo : null,
    banner_url:
      input.banner_url && input.banner_url !== "" ? input.banner_url : null,
    chartered: input.chartered ?? null,
    zone: input.zone && input.zone !== "" ? input.zone : null,
    region: input.region && input.region !== "" ? input.region : null,
    is_active: input.is_active,
  };
}
