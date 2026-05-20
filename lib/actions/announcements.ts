"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireDistrictOfficer } from "@/lib/auth/session";
import { cache, invalidate } from "@/lib/redis";
import {
  announcementInputSchema,
  type AnnouncementInput,
  type AnnouncementStatus,
} from "@/lib/validators/announcements";
import type { ActionResult } from "./auth";

const CACHE_KEY_PUBLISHED = "announcements:published";
const CACHE_PREFIX = "announcements:";

export type AnnouncementRow = {
  id: string;
  title: string;
  content: string;
  status: AnnouncementStatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

// ----------------- queries -----------------

// Used by the district CRUD page. Returns everything so officers can see
// drafts and archived items too.
export async function listAllAnnouncements(): Promise<AnnouncementRow[]> {
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("announcements")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    console.warn("[announcements] list failed", error.message);
    return [];
  }
  return (data ?? []) as unknown as AnnouncementRow[];
}

// Public: latest 5 published. Cached at announcements:published for 60s.
export async function listPublishedAnnouncements(
  limit = 5,
): Promise<AnnouncementRow[]> {
  return cache(CACHE_KEY_PUBLISHED, 60, async () => {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("announcements")
      .select("*")
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) {
      console.warn("[announcements] listPublished failed", error.message);
      return [];
    }
    return (data ?? []) as unknown as AnnouncementRow[];
  });
}

export async function getAnnouncementById(
  id: string,
): Promise<AnnouncementRow | null> {
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("announcements")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) return null;
  return (data as unknown as AnnouncementRow) ?? null;
}

// ----------------- mutations -----------------

export async function createAnnouncement(
  input: AnnouncementInput,
): Promise<ActionResult<{ id: string }>> {
  const parsed = announcementInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }

  const info = await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();

  const { data, error } = await admin
    .from("announcements")
    .insert({
      title: parsed.data.title,
      content: parsed.data.content,
      status: parsed.data.status,
      created_by: info.user.id,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Could not create." };
  }

  await invalidate(CACHE_PREFIX);
  revalidatePath("/dashboard/district/announcements");
  if (parsed.data.status === "published") {
    revalidatePath("/");
    revalidatePath("/dashboard");
  }

  return { ok: true, data: { id: (data as { id: string }).id } };
}

export async function updateAnnouncement(
  id: string,
  input: AnnouncementInput,
): Promise<ActionResult> {
  const parsed = announcementInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }

  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();

  const { error } = await admin
    .from("announcements")
    .update({
      title: parsed.data.title,
      content: parsed.data.content,
      status: parsed.data.status,
    })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  await invalidate(CACHE_PREFIX);
  revalidatePath("/dashboard/district/announcements");
  revalidatePath(`/dashboard/district/announcements/${id}/edit`);
  revalidatePath("/");
  revalidatePath("/dashboard");

  return { ok: true, data: undefined };
}

export async function deleteAnnouncement(id: string): Promise<ActionResult> {
  await requireDistrictOfficer();
  const admin = createSupabaseAdminClient();

  const { error } = await admin.from("announcements").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  await invalidate(CACHE_PREFIX);
  revalidatePath("/dashboard/district/announcements");
  revalidatePath("/");
  revalidatePath("/dashboard");

  return { ok: true, data: undefined };
}
