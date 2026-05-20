"use server";

import { randomBytes } from "node:crypto";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  isClubOfficerOf,
  isDistrictOfficer,
  requireUser,
} from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";
import {
  createMemberSchema,
  type CreateMemberInput,
} from "@/lib/validators/members";
import type { ActionResult } from "./auth";

// Server-only API. Used by Module 3 (single add + CSV bulk import).
//
// The flow:
//  1. Authorize: caller must be a club officer of input.club_id (or a
//     district officer for cross-club provisioning).
//  2. Generate a 32-char random temp password — never logged, never emailed.
//  3. Create the Supabase Auth user (email_confirm: true so no verification
//     email goes out).
//  4. Insert the user_profiles row keyed on the auth user id.
//  5. If step 4 fails, delete the auth user so we don't leave an orphan.
export async function createMemberAccount(
  input: CreateMemberInput,
): Promise<ActionResult<{ id: string }>> {
  const parsed = createMemberSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const info = await requireUser();

  const authorized =
    (await isDistrictOfficer(info.user.id)) ||
    (await isClubOfficerOf(info.user.id, parsed.data.club_id));
  if (!authorized) {
    return { ok: false, error: "You can only add members to your own club." };
  }

  const admin = createSupabaseAdminClient();
  // 32 chars of base64url is ~192 bits of entropy. Plenty for a temp password.
  const tempPassword = randomBytes(24).toString("base64url");

  const { data: created, error: createError } = await admin.auth.admin.createUser(
    {
      email: parsed.data.email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: { name: parsed.data.name },
    },
  );

  if (createError || !created.user) {
    return {
      ok: false,
      error:
        createError?.message ??
        "Could not create the auth account for this member.",
    };
  }

  const newUserId = created.user.id;
  const dob =
    parsed.data.dob && parsed.data.dob !== "" ? parsed.data.dob : null;
  const mylciId =
    parsed.data.mylci_id && parsed.data.mylci_id !== ""
      ? parsed.data.mylci_id
      : null;

  const { error: profileError } = await admin.from("user_profiles").insert({
    id: newUserId,
    name: parsed.data.name,
    email: parsed.data.email,
    nic: parsed.data.nic,
    dob,
    mylci_id: mylciId,
    club_id: parsed.data.club_id,
    role: parsed.data.role ?? null,
    temp_password_changed: false,
    created_by: info.user.id,
  });

  if (profileError) {
    // Roll back the auth user so we never leave a half-provisioned account.
    await admin.auth.admin.deleteUser(newUserId).catch(() => {});
    return {
      ok: false,
      error: profileError.message,
    };
  }

  await logAudit(info.user.id, "member.create", "member", newUserId, {
    club_id: parsed.data.club_id,
    email: parsed.data.email,
  });

  return { ok: true, data: { id: newUserId } };
}
