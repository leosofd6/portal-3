"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireDistrictOfficer } from "@/lib/auth/session";
import { cache, invalidate } from "@/lib/redis";
import {
  publicationInputSchema,
  type PublicationInput,
  type PublicationType,
} from "@/lib/validators/publications";
import type { ActionResult } from "./auth";

const CACHE_PREFIX = "publications:";

export type PublicationRow = {
  id: string;
  type: PublicationType;
  title: string;
  slug: string;
  pdf_url: string;
  cover_image_url: string | null;
  description: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

// ----------------- queries -----------------

export async function listPublications(
  filterType?: PublicationType | "all",
): Promise<PublicationRow[]> {
  const admin = createSupabaseAdminClient();
  let query = admin
    .from("publications")
    .select("*")
    .order("created_at", { ascending: false });
  if (filterType && filterType !== "all") {
    query = query.eq("type", filterType);
  }
  const { data, error } = await query;
  if (error) {
    console.warn("[publications] list failed", error.message);
    return [];
  }
  return (data ?? []) as unknown as PublicationRow[];
}

// Public list — cached. Used by the /publications grid.
export async function listPublicationsCached(
  filterType?: PublicationType | "all",
): Promise<PublicationRow[]> {
  const key = `${CACHE_PREFIX}list:${filterType ?? "all"}`;
  return cache(key, 60, () => listPublications(filterType));
}

export async function getPublicationById(
  id: string,
): Promise<PublicationRow | null> {
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("publications")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) return null;
  return (data as unknown as PublicationRow) ?? null;
}

export async function getPublicationBySlug(
  slug: string,
): Promise<PublicationRow | null> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("publications")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) return null;
  return (data as unknown as PublicationRow) ?? null;
}

// ----------------- mutations -----------------

export async function createPublication(
  input: PublicationInput,
): Promise<ActionResult<{ id: string; slug: string }>> {
  const parsed = publicationInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }

  const info = await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const payload = toDb(parsed.data);

  const { data, error } = await admin
    .from("publications")
    .insert({ ...payload, created_by: info.user.id })
    .select("id, slug")
    .single();

  if (error || !data) {
    return { ok: false, error: friendlySlugError(error?.message) };
  }

  await invalidate(CACHE_PREFIX);
  revalidatePath("/dashboard/district/publications");
  revalidatePath("/publications");

  return {
    ok: true,
    data: {
      id: (data as { id: string }).id,
      slug: (data as { slug: string }).slug,
    },
  };
}

export async function updatePublication(
  id: string,
  input: PublicationInput,
): Promise<ActionResult> {
  const parsed = publicationInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }

  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();

  // Fetch the old slug so we can revalidate that old path too.
  const { data: existing } = await admin
    .from("publications")
    .select("slug")
    .eq("id", id)
    .maybeSingle();
  const oldSlug = (existing as { slug?: string } | null)?.slug;

  const { error } = await admin
    .from("publications")
    .update(toDb(parsed.data))
    .eq("id", id);

  if (error) return { ok: false, error: friendlySlugError(error.message) };

  await invalidate(CACHE_PREFIX);
  revalidatePath("/dashboard/district/publications");
  revalidatePath("/publications");
  revalidatePath(`/publications/${parsed.data.slug}`);
  if (oldSlug && oldSlug !== parsed.data.slug) {
    revalidatePath(`/publications/${oldSlug}`);
  }

  return { ok: true, data: undefined };
}

export async function deletePublication(id: string): Promise<ActionResult> {
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();

  const { error } = await admin.from("publications").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  await invalidate(CACHE_PREFIX);
  revalidatePath("/dashboard/district/publications");
  revalidatePath("/publications");

  return { ok: true, data: undefined };
}

// ----------------- helpers -----------------

function toDb(input: PublicationInput): Record<string, unknown> {
  return {
    type: input.type,
    title: input.title,
    slug: input.slug,
    pdf_url: input.pdf_url,
    cover_image_url:
      input.cover_image_url && input.cover_image_url !== ""
        ? input.cover_image_url
        : null,
    description:
      input.description && input.description !== "" ? input.description : null,
  };
}

function friendlySlugError(message: string | undefined): string {
  if (!message) return "Could not save.";
  if (message.toLowerCase().includes("duplicate"))
    return "A publication with that slug already exists.";
  return message;
}

// ============================================================================
// Public — homepage card
// ============================================================================

export async function getLatestPublication(): Promise<PublicationRow | null> {
  return cache(`${CACHE_PREFIX}latest`, 60, async () => {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("publications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) return null;
    return (data as unknown as PublicationRow) ?? null;
  });
}
