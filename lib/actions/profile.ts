"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/session";
import {
  changePasswordSchema,
  updateProfileSchema,
  type ChangePasswordInput,
  type UpdateProfileInput,
} from "@/lib/validators/auth";
import type { ActionResult } from "./auth";

export async function updateProfile(
  input: UpdateProfileInput,
): Promise<ActionResult> {
  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Please check the form for errors." };
  }

  const info = await requireUser();

  const dob = parsed.data.dob && parsed.data.dob !== "" ? parsed.data.dob : null;
  const avatarUrl =
    parsed.data.avatar_url && parsed.data.avatar_url !== ""
      ? parsed.data.avatar_url
      : null;

  try {
    const admin = createSupabaseAdminClient();
    const { error } = await admin
      .from("user_profiles")
      .update({
        name: parsed.data.name,
        dob,
        avatar_url: avatarUrl,
      })
      .eq("id", info.user.id);

    if (error) {
      return { ok: false, error: error.message };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      error: `Could not save profile: ${message}`,
    };
  }

  revalidatePath("/dashboard/profile");
  return { ok: true, data: undefined };
}

export async function changePassword(
  input: ChangePasswordInput,
): Promise<ActionResult> {
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid password.",
    };
  }

  const info = await requireUser();

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  // Flip the forced-change flag so the user isn't bounced back here.
  try {
    const admin = createSupabaseAdminClient();
    await admin
      .from("user_profiles")
      .update({ temp_password_changed: true })
      .eq("id", info.user.id);
  } catch {
    // Schema may not exist yet — password change still succeeded.
  }

  revalidatePath("/dashboard/profile");
  return { ok: true, data: undefined };
}
