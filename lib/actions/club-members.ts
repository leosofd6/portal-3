"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  isClubOfficerOf,
  isDistrictOfficer,
  requireUser,
} from "@/lib/auth/session";
import {
  memberCsvRowSchema,
  updateMemberSchema,
  type MemberCsvRow,
  type UpdateMemberInput,
} from "@/lib/validators/clubs";
import { createMemberAccount } from "./members";
import type { ActionResult } from "./auth";

export type ClubMember = {
  id: string;
  name: string | null;
  email: string | null;
  nic: string | null;
  dob: string | null;
  mylci_id: string | null;
  role: string | null;
  avatar_url: string | null;
  created_at: string | null;
  temp_password_changed: boolean | null;
  is_active: boolean | null;
};

export async function listClubMembers(
  clubId: string,
  options: { search?: string; includeInactive?: boolean } = {},
): Promise<ClubMember[]> {
  const info = await requireUser();
  const authorized =
    (await isDistrictOfficer(info.user.id)) ||
    (await isClubOfficerOf(info.user.id, clubId));
  if (!authorized) return [];

  const admin = createSupabaseAdminClient();
  // SELECT * so the query keeps working before the is_active migration is
  // applied. We do the active-filter in JS below — works whether the column
  // exists (treating undefined/null as active) or not.
  let query = admin
    .from("user_profiles")
    .select("*")
    .eq("club_id", clubId)
    .order("name", { ascending: true });

  if (options.search && options.search.trim() !== "") {
    const pattern = `%${options.search.trim()}%`;
    query = query.or(
      `name.ilike.${pattern},email.ilike.${pattern},nic.ilike.${pattern},mylci_id.ilike.${pattern}`,
    );
  }

  const { data, error } = await query;
  if (error) {
    console.warn("[club-members] list failed", error.message);
    return [];
  }
  const all = (data ?? []) as unknown as ClubMember[];
  if (options.includeInactive) return all;
  return all.filter((m) => m.is_active !== false);
}

export async function updateMember(
  clubId: string,
  input: UpdateMemberInput,
): Promise<ActionResult> {
  const parsed = updateMemberSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }

  const info = await requireUser();
  const authorized =
    (await isDistrictOfficer(info.user.id)) ||
    (await isClubOfficerOf(info.user.id, clubId));
  if (!authorized) {
    return { ok: false, error: "You can only edit members of your own club." };
  }

  const admin = createSupabaseAdminClient();
  // Confirm the member belongs to the club we're acting on — defence in depth.
  const { data: existing, error: lookupError } = await admin
    .from("user_profiles")
    .select("id, club_id")
    .eq("id", parsed.data.user_id)
    .maybeSingle();
  if (lookupError || !existing) {
    return { ok: false, error: "Member not found." };
  }
  if ((existing as { club_id: string | null }).club_id !== clubId) {
    return { ok: false, error: "That member isn't in this club." };
  }

  const { error } = await admin
    .from("user_profiles")
    .update({
      name: parsed.data.name,
      dob:
        parsed.data.dob && parsed.data.dob !== "" ? parsed.data.dob : null,
      mylci_id:
        parsed.data.mylci_id && parsed.data.mylci_id !== ""
          ? parsed.data.mylci_id
          : null,
      role:
        parsed.data.role && parsed.data.role !== "" ? parsed.data.role : null,
    })
    .eq("id", parsed.data.user_id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/dashboard/club/members");
  revalidatePath(`/dashboard/district/clubs/${clubId}`);
  return { ok: true, data: undefined };
}

export async function deactivateMember(
  clubId: string,
  userId: string,
): Promise<ActionResult> {
  const info = await requireUser();
  const authorized =
    (await isDistrictOfficer(info.user.id)) ||
    (await isClubOfficerOf(info.user.id, clubId));
  if (!authorized) {
    return { ok: false, error: "Forbidden." };
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("user_profiles")
    .update({ is_active: false })
    .eq("id", userId)
    .eq("club_id", clubId);

  if (error) {
    return {
      ok: false,
      error: `${error.message}. (Did you apply the is_active migration?)`,
    };
  }

  revalidatePath("/dashboard/club/members");
  revalidatePath(`/dashboard/district/clubs/${clubId}`);
  return { ok: true, data: undefined };
}

export async function reactivateMember(
  clubId: string,
  userId: string,
): Promise<ActionResult> {
  const info = await requireUser();
  const authorized =
    (await isDistrictOfficer(info.user.id)) ||
    (await isClubOfficerOf(info.user.id, clubId));
  if (!authorized) return { ok: false, error: "Forbidden." };

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("user_profiles")
    .update({ is_active: true })
    .eq("id", userId)
    .eq("club_id", clubId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/dashboard/club/members");
  return { ok: true, data: undefined };
}

// ---------- bulk import ----------

export type BulkImportRowResult =
  | { row: number; ok: true; userId: string; input: MemberCsvRow }
  | {
      row: number;
      ok: false;
      error: string;
      input: Partial<MemberCsvRow> & { _raw?: Record<string, string> };
    };

export type BulkImportSummary = {
  total: number;
  succeeded: number;
  failed: number;
  results: BulkImportRowResult[];
};

// Validate-only pass for the CSV preview screen.
export async function validateMemberCsv(
  rows: Array<Record<string, string>>,
): Promise<BulkImportSummary> {
  await requireUser();

  const results: BulkImportRowResult[] = rows.map((raw, i) => {
    const parsed = memberCsvRowSchema.safeParse({
      name: raw.name ?? "",
      email: raw.email ?? "",
      nic: raw.nic ?? "",
      dob: raw.dob ?? "",
      mylci_id: raw.mylci_id ?? "",
      role: raw.role ?? "",
    });
    if (!parsed.success) {
      return {
        row: i + 1,
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid row",
        input: { _raw: raw },
      };
    }
    return {
      row: i + 1,
      ok: true,
      userId: "",
      input: parsed.data,
    };
  });

  const succeeded = results.filter((r) => r.ok).length;
  return {
    total: results.length,
    succeeded,
    failed: results.length - succeeded,
    results,
  };
}

// Commit pass: create each valid row via createMemberAccount. Errors are
// captured per row so a few bad rows don't take down the whole batch.
export async function commitMemberCsv(
  clubId: string,
  rows: Array<Record<string, string>>,
): Promise<BulkImportSummary> {
  const info = await requireUser();
  const authorized =
    (await isDistrictOfficer(info.user.id)) ||
    (await isClubOfficerOf(info.user.id, clubId));
  if (!authorized) {
    return {
      total: rows.length,
      succeeded: 0,
      failed: rows.length,
      results: rows.map((raw, i) => ({
        row: i + 1,
        ok: false as const,
        error: "Forbidden: not an officer of this club.",
        input: { _raw: raw },
      })),
    };
  }

  const results: BulkImportRowResult[] = [];
  for (let i = 0; i < rows.length; i++) {
    const raw = rows[i];
    const parsed = memberCsvRowSchema.safeParse({
      name: raw.name ?? "",
      email: raw.email ?? "",
      nic: raw.nic ?? "",
      dob: raw.dob ?? "",
      mylci_id: raw.mylci_id ?? "",
      role: raw.role ?? "",
    });
    if (!parsed.success) {
      results.push({
        row: i + 1,
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid row",
        input: { _raw: raw },
      });
      continue;
    }

    const result = await createMemberAccount({
      name: parsed.data.name,
      email: parsed.data.email,
      nic: parsed.data.nic,
      dob: parsed.data.dob,
      mylci_id: parsed.data.mylci_id,
      role: parsed.data.role,
      club_id: clubId,
    });

    if (result.ok) {
      results.push({
        row: i + 1,
        ok: true,
        userId: result.data.id,
        input: parsed.data,
      });
    } else {
      results.push({
        row: i + 1,
        ok: false,
        error: result.error,
        input: parsed.data,
      });
    }
  }

  const succeeded = results.filter((r) => r.ok).length;

  revalidatePath("/dashboard/club/members");
  revalidatePath(`/dashboard/district/clubs/${clubId}`);

  return {
    total: results.length,
    succeeded,
    failed: results.length - succeeded,
    results,
  };
}
