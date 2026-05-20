import "server-only";

import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type AppRole = "district" | "club" | "member";

export type UserProfile = {
  id: string;
  name: string | null;
  email: string | null;
  nic: string | null;
  dob: string | null;
  mylci_id: string | null;
  avatar_url: string | null;
  is_admin: boolean | null;
  temp_password_changed: boolean | null;
  // Schema may evolve — keep this open until db/schema.sql is loaded.
  [key: string]: unknown;
};

export type ClubExecRow = {
  user_id: string;
  club_id: string;
  role: string | null;
  leo_role: string | null;
  created_at: string | null;
};

export type SessionInfo = {
  user: User;
  profile: UserProfile | null;
};

// React `cache` memoises per render pass so each helper called multiple times
// inside one request only hits Supabase once.
//
// We use `auth.getUser()` here instead of `auth.getSession()`. getSession()
// trusts cookies as-is, which Supabase warns against because the cookie value
// might be tampered with. getUser() makes an authenticated request to the
// Supabase Auth server to verify the JWT.
export const getSession = cache(async (): Promise<SessionInfo | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const profile = await loadUserProfile(data.user.id);

  return {
    user: data.user,
    profile,
  };
});

export const getCurrentUserProfile = cache(
  async (): Promise<UserProfile | null> => {
    const info = await getSession();
    return info?.profile ?? null;
  },
);

export const getCurrentClubExecRoles = cache(
  async (): Promise<ClubExecRow[]> => {
    const info = await getSession();
    if (!info) return [];

    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("club_executives")
      .select("user_id, club_id, role, leo_role, created_at")
      .eq("user_id", info.user.id)
      .order("created_at", { ascending: false });

    if (error) {
      // Schema may not exist yet — surface the error in dev but never crash.
      if (process.env.NODE_ENV !== "production") {
        console.warn("[auth] club_executives lookup failed", error.message);
      }
      return [];
    }
    return (data ?? []) as unknown as ClubExecRow[];
  },
);

export const isDistrictOfficer = cache(async (userId: string): Promise<boolean> => {
  const admin = createSupabaseAdminClient();

  // 1. is_admin flag is the cheapest check.
  const { data: profile } = await admin
    .from("user_profiles")
    .select("is_admin")
    .eq("id", userId)
    .maybeSingle();

  if (profile && (profile as { is_admin?: boolean | null }).is_admin) {
    return true;
  }

  // 2. Otherwise, a district_council_members row in the active council year.
  const year = new Date().getUTCFullYear();
  const { data: councils } = await admin
    .from("district_councils")
    .select("id, start_year, end_year")
    .lte("start_year", year)
    .gte("end_year", year);

  const activeCouncilIds =
    (councils as Array<{ id: string }> | null)?.map((c) => c.id) ?? [];
  if (activeCouncilIds.length === 0) return false;

  const { data: membership } = await admin
    .from("district_council_members")
    .select("id")
    .eq("user_id", userId)
    .in("council_id", activeCouncilIds)
    .limit(1);

  return Array.isArray(membership) && membership.length > 0;
});

export const isClubOfficerOf = cache(
  async (userId: string, clubId: string): Promise<boolean> => {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("club_executives")
      .select("user_id")
      .eq("user_id", userId)
      .eq("club_id", clubId)
      .limit(1);
    if (error) return false;
    return Array.isArray(data) && data.length > 0;
  },
);

export const getRole = cache(async (): Promise<AppRole | null> => {
  const info = await getSession();
  if (!info) return null;

  if (await isDistrictOfficer(info.user.id)) return "district";

  const execRows = await getCurrentClubExecRoles();
  if (execRows.length > 0) return "club";

  return "member";
});

export async function requireUser(): Promise<SessionInfo> {
  const info = await getSession();
  if (!info) redirect("/login");
  return info;
}

export async function requireDistrictOfficer(): Promise<SessionInfo> {
  const info = await requireUser();
  if (!(await isDistrictOfficer(info.user.id))) notFound();
  return info;
}

export async function requireClubOfficer(): Promise<SessionInfo> {
  const info = await requireUser();
  const roles = await getCurrentClubExecRoles();
  if (roles.length === 0) notFound();
  return info;
}

async function loadUserProfile(userId: string): Promise<UserProfile | null> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("user_profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[auth] user_profiles lookup failed", error.message);
    }
    return null;
  }
  return (data as unknown as UserProfile) ?? null;
}
