"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireDistrictOfficer } from "@/lib/auth/session";
import { cache, invalidate } from "@/lib/redis";
import {
  categoryInputSchema,
  councilInputSchema,
  memberInputSchema,
  positionTypeInputSchema,
  type CategoryInput,
  type CouncilInput,
  type MemberInput,
  type PositionTypeInput,
} from "@/lib/validators/council";
import type { ActionResult } from "./auth";

const CACHE_PREFIX = "council:";

export type CouncilRow = {
  id: string;
  slug: string;
  start_year: number;
  end_year: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type CategoryRow = {
  id: string;
  council_id: string;
  name: string;
  slug: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type PositionTypeRow = {
  id: string;
  council_id: string;
  type_name: string;
  sort: number;
  created_at: string;
  updated_at: string;
};

export type MemberRow = {
  id: string;
  council_id: string;
  category_id: string | null;
  position_type_id: string | null;
  user_id: string | null;
  name: string;
  slug: string;
  photo_url: string | null;
  bio: string | null;
  position_title: string | null;
  email: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

// ============================================================================
// Councils
// ============================================================================

export async function listCouncils(): Promise<CouncilRow[]> {
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("district_councils")
    .select("*")
    .order("start_year", { ascending: false });
  if (error) {
    console.warn("[council] list failed", error.message);
    return [];
  }
  return (data ?? []) as unknown as CouncilRow[];
}

export async function getCouncilById(id: string): Promise<CouncilRow | null> {
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("district_councils")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) return null;
  return (data as unknown as CouncilRow) ?? null;
}

// Public: pick the council whose year range contains the current year.
// Falls back to the most-recent active council if none match exactly.
export async function getActiveCouncil(): Promise<CouncilRow | null> {
  return cache(`${CACHE_PREFIX}active`, 120, async () => {
    const admin = createSupabaseAdminClient();
    const year = new Date().getUTCFullYear();
    const { data: byYear } = await admin
      .from("district_councils")
      .select("*")
      .eq("is_active", true)
      .lte("start_year", year)
      .gte("end_year", year)
      .order("start_year", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (byYear) return byYear as unknown as CouncilRow;

    const { data: anyActive } = await admin
      .from("district_councils")
      .select("*")
      .eq("is_active", true)
      .order("start_year", { ascending: false })
      .limit(1)
      .maybeSingle();
    return (anyActive as unknown as CouncilRow) ?? null;
  });
}

export async function createCouncil(
  input: CouncilInput,
): Promise<ActionResult<{ id: string }>> {
  const parsed = councilInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid council input.",
    };
  }

  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("district_councils")
    .insert(parsed.data)
    .select("id")
    .single();
  if (error || !data) {
    return { ok: false, error: friendlyCouncilError(error?.message ?? "Could not create.") };
  }

  await invalidate(CACHE_PREFIX);
  revalidatePath("/dashboard/district/council");
  revalidatePath("/council");

  return { ok: true, data: { id: (data as { id: string }).id } };
}

export async function updateCouncil(
  id: string,
  input: CouncilInput,
): Promise<ActionResult> {
  const parsed = councilInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid council input.",
    };
  }

  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("district_councils")
    .update(parsed.data)
    .eq("id", id);
  if (error) return { ok: false, error: friendlyCouncilError(error.message) };

  await invalidate(CACHE_PREFIX);
  revalidatePath("/dashboard/district/council");
  revalidatePath(`/dashboard/district/council/${id}`);
  revalidatePath("/council");

  return { ok: true, data: undefined };
}

export async function deleteCouncil(id: string): Promise<ActionResult> {
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("district_councils")
    .delete()
    .eq("id", id);
  if (error) return { ok: false, error: error.message };
  await invalidate(CACHE_PREFIX);
  revalidatePath("/dashboard/district/council");
  revalidatePath("/council");
  return { ok: true, data: undefined };
}

// ============================================================================
// Categories
// ============================================================================

export async function listCategories(
  councilId: string,
): Promise<CategoryRow[]> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("council_member_categories")
    .select("*")
    .eq("council_id", councilId)
    .order("display_order", { ascending: true });
  if (error) return [];
  return (data ?? []) as unknown as CategoryRow[];
}

export async function createCategory(
  councilId: string,
  input: CategoryInput,
): Promise<ActionResult<{ id: string }>> {
  const parsed = categoryInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("council_member_categories")
    .insert({ ...parsed.data, council_id: councilId })
    .select("id")
    .single();
  if (error || !data) {
    return { ok: false, error: friendlySlugError(error?.message) };
  }
  await invalidate(CACHE_PREFIX);
  revalidatePath(`/dashboard/district/council/${councilId}`);
  revalidatePath("/council");
  return { ok: true, data: { id: (data as { id: string }).id } };
}

export async function updateCategory(
  id: string,
  councilId: string,
  input: CategoryInput,
): Promise<ActionResult> {
  const parsed = categoryInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("council_member_categories")
    .update(parsed.data)
    .eq("id", id)
    .eq("council_id", councilId);
  if (error) return { ok: false, error: friendlySlugError(error.message) };
  await invalidate(CACHE_PREFIX);
  revalidatePath(`/dashboard/district/council/${councilId}`);
  revalidatePath("/council");
  return { ok: true, data: undefined };
}

export async function deleteCategory(
  id: string,
  councilId: string,
): Promise<ActionResult> {
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("council_member_categories")
    .delete()
    .eq("id", id)
    .eq("council_id", councilId);
  if (error) return { ok: false, error: error.message };
  await invalidate(CACHE_PREFIX);
  revalidatePath(`/dashboard/district/council/${councilId}`);
  revalidatePath("/council");
  return { ok: true, data: undefined };
}

export async function reorderCategories(
  councilId: string,
  orderedIds: string[],
): Promise<ActionResult> {
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  // Apply each update sequentially. The list is small (≤ a few dozen).
  for (let i = 0; i < orderedIds.length; i++) {
    const { error } = await admin
      .from("council_member_categories")
      .update({ display_order: i })
      .eq("id", orderedIds[i])
      .eq("council_id", councilId);
    if (error) return { ok: false, error: error.message };
  }
  await invalidate(CACHE_PREFIX);
  revalidatePath(`/dashboard/district/council/${councilId}`);
  revalidatePath("/council");
  return { ok: true, data: undefined };
}

// ============================================================================
// Position types
// ============================================================================

export async function listPositionTypes(
  councilId: string,
): Promise<PositionTypeRow[]> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("district_council_member_types")
    .select("*")
    .eq("council_id", councilId)
    .order("sort", { ascending: true });
  if (error) return [];
  return (data ?? []) as unknown as PositionTypeRow[];
}

export async function createPositionType(
  councilId: string,
  input: PositionTypeInput,
): Promise<ActionResult<{ id: string }>> {
  const parsed = positionTypeInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("district_council_member_types")
    .insert({ ...parsed.data, council_id: councilId })
    .select("id")
    .single();
  if (error || !data) {
    return { ok: false, error: error?.message ?? "Could not create." };
  }
  await invalidate(CACHE_PREFIX);
  revalidatePath(`/dashboard/district/council/${councilId}`);
  return { ok: true, data: { id: (data as { id: string }).id } };
}

export async function updatePositionType(
  id: string,
  councilId: string,
  input: PositionTypeInput,
): Promise<ActionResult> {
  const parsed = positionTypeInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("district_council_member_types")
    .update(parsed.data)
    .eq("id", id)
    .eq("council_id", councilId);
  if (error) return { ok: false, error: error.message };
  await invalidate(CACHE_PREFIX);
  revalidatePath(`/dashboard/district/council/${councilId}`);
  return { ok: true, data: undefined };
}

export async function deletePositionType(
  id: string,
  councilId: string,
): Promise<ActionResult> {
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("district_council_member_types")
    .delete()
    .eq("id", id)
    .eq("council_id", councilId);
  if (error) return { ok: false, error: error.message };
  await invalidate(CACHE_PREFIX);
  revalidatePath(`/dashboard/district/council/${councilId}`);
  return { ok: true, data: undefined };
}

// ============================================================================
// Members
// ============================================================================

export async function listMembers(
  councilId: string,
  options: { activeOnly?: boolean } = {},
): Promise<MemberRow[]> {
  const admin = createSupabaseAdminClient();
  let query = admin
    .from("district_council_members")
    .select("*")
    .eq("council_id", councilId)
    .order("display_order", { ascending: true });
  if (options.activeOnly) query = query.eq("is_active", true);
  const { data, error } = await query;
  if (error) return [];
  return (data ?? []) as unknown as MemberRow[];
}

export async function getMemberById(id: string): Promise<MemberRow | null> {
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("district_council_members")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) return null;
  return (data as unknown as MemberRow) ?? null;
}

export async function getMemberBySlug(
  councilId: string,
  slug: string,
): Promise<MemberRow | null> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("district_council_members")
    .select("*")
    .eq("council_id", councilId)
    .eq("slug", slug)
    .maybeSingle();
  if (error) return null;
  return (data as unknown as MemberRow) ?? null;
}

export async function createMember(
  councilId: string,
  input: MemberInput,
): Promise<ActionResult<{ id: string }>> {
  const parsed = memberInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const payload = memberToDb(parsed.data, councilId);
  const { data, error } = await admin
    .from("district_council_members")
    .insert(payload)
    .select("id")
    .single();
  if (error || !data) {
    return { ok: false, error: friendlySlugError(error?.message) };
  }
  await invalidate(CACHE_PREFIX);
  revalidatePath(`/dashboard/district/council/${councilId}`);
  revalidatePath("/council");
  return { ok: true, data: { id: (data as { id: string }).id } };
}

export async function updateMember(
  id: string,
  councilId: string,
  input: MemberInput,
): Promise<ActionResult> {
  const parsed = memberInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const payload = memberToDb(parsed.data, councilId);
  const { error } = await admin
    .from("district_council_members")
    .update(payload)
    .eq("id", id)
    .eq("council_id", councilId);
  if (error) return { ok: false, error: friendlySlugError(error.message) };
  await invalidate(CACHE_PREFIX);
  revalidatePath(`/dashboard/district/council/${councilId}`);
  revalidatePath(`/dashboard/district/council/${councilId}/members/${id}/edit`);
  revalidatePath("/council");
  revalidatePath(`/council/${parsed.data.slug}`);
  return { ok: true, data: undefined };
}

export async function deleteMember(
  id: string,
  councilId: string,
): Promise<ActionResult> {
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("district_council_members")
    .delete()
    .eq("id", id)
    .eq("council_id", councilId);
  if (error) return { ok: false, error: error.message };
  await invalidate(CACHE_PREFIX);
  revalidatePath(`/dashboard/district/council/${councilId}`);
  revalidatePath("/council");
  return { ok: true, data: undefined };
}

export async function reorderMembers(
  councilId: string,
  orderedIds: string[],
): Promise<ActionResult> {
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  for (let i = 0; i < orderedIds.length; i++) {
    const { error } = await admin
      .from("district_council_members")
      .update({ display_order: i })
      .eq("id", orderedIds[i])
      .eq("council_id", councilId);
    if (error) return { ok: false, error: error.message };
  }
  await invalidate(CACHE_PREFIX);
  revalidatePath(`/dashboard/district/council/${councilId}`);
  revalidatePath("/council");
  return { ok: true, data: undefined };
}

// ============================================================================
// Helpers
// ============================================================================

function memberToDb(
  input: MemberInput,
  councilId: string,
): Record<string, unknown> {
  return {
    council_id: councilId,
    name: input.name,
    slug: input.slug,
    position_title:
      input.position_title && input.position_title !== ""
        ? input.position_title
        : null,
    email: input.email && input.email !== "" ? input.email : null,
    photo_url:
      input.photo_url && input.photo_url !== "" ? input.photo_url : null,
    bio: input.bio && input.bio !== "" ? input.bio : null,
    category_id:
      input.category_id && input.category_id !== "" ? input.category_id : null,
    position_type_id:
      input.position_type_id && input.position_type_id !== ""
        ? input.position_type_id
        : null,
    user_id: input.user_id && input.user_id !== "" ? input.user_id : null,
    display_order: input.display_order,
    is_active: input.is_active,
  };
}

function friendlyCouncilError(message: string): string {
  if (message.toLowerCase().includes("overlap")) return message;
  if (message.toLowerCase().includes("duplicate"))
    return "A council with that slug already exists.";
  return message;
}

function friendlySlugError(message: string | undefined): string {
  if (!message) return "Could not save.";
  if (message.toLowerCase().includes("duplicate"))
    return "Slug already exists in this council.";
  return message;
}

// ============================================================================
// Public — homepage callout
// ============================================================================

// Picks the "council president" for the homepage callout. Falls back gracefully
// when the data doesn't perfectly match the expected shape:
//
//   1. First active member whose position_type.type_name matches /president/i.
//   2. First active member whose category slug is "top-officers" (display_order asc).
//   3. First active member by display_order.
//
// Returning null is fine — the homepage hides the callout.
export async function getCouncilPresident(): Promise<MemberRow | null> {
  return cache(`${CACHE_PREFIX}president`, 120, async () => {
    const council = await getActiveCouncil();
    if (!council) return null;

    const [members, positionTypes, categories] = await Promise.all([
      listMembers(council.id, { activeOnly: true }),
      listPositionTypes(council.id),
      listCategories(council.id),
    ]);
    if (members.length === 0) return null;

    // 1. Match by position type containing "president".
    const presidentTypeIds = positionTypes
      .filter((p) => /president/i.test(p.type_name))
      .map((p) => p.id);
    if (presidentTypeIds.length > 0) {
      const match = members.find(
        (m) => m.position_type_id && presidentTypeIds.includes(m.position_type_id),
      );
      if (match) return match;
    }

    // 2. Match by category slug.
    const topCategory = categories.find((c) => c.slug === "top-officers");
    if (topCategory) {
      const match = members.find((m) => m.category_id === topCategory.id);
      if (match) return match;
    }

    // 3. Fallback: first by display_order (members are already sorted).
    return members[0];
  });
}
