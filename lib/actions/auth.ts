"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { signInSchema, type SignInInput } from "@/lib/validators/auth";

// Discriminated-union return shape so client code can `if (!res.ok)` cleanly.
export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export async function signIn(
  input: SignInInput,
  nextPath?: string,
): Promise<ActionResult> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Please check your email and password." };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error || !data.user) {
    return {
      ok: false,
      error: friendlyAuthError(error?.message ?? "Sign in failed"),
    };
  }

  const target = await resolveLandingPath(data.user.id, nextPath);
  redirect(target);
}

export async function signOut(): Promise<never> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}

// Where to send a freshly-signed-in user.
// - If their profile flag temp_password_changed is false, force the profile page.
// - Otherwise honour the `next` query param if it's a safe in-app path.
// - Fall back to /dashboard.
async function resolveLandingPath(
  userId: string,
  nextPath?: string,
): Promise<string> {
  const forced = await needsForcedPasswordChange(userId);
  if (forced) return "/dashboard/profile?force=pw";
  if (nextPath && isSafeRelativePath(nextPath)) return nextPath;
  return "/dashboard";
}

async function needsForcedPasswordChange(userId: string): Promise<boolean> {
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("user_profiles")
      .select("temp_password_changed")
      .eq("id", userId)
      .maybeSingle();
    if (error || !data) return false;
    return (
      (data as { temp_password_changed?: boolean | null })
        .temp_password_changed === false
    );
  } catch {
    // Service-role key missing or table not yet created.
    return false;
  }
}

function isSafeRelativePath(path: string): boolean {
  return path.startsWith("/") && !path.startsWith("//") && !path.includes(":");
}

function friendlyAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Email or password is incorrect.";
  }
  if (lower.includes("email not confirmed")) {
    return "Your email isn't confirmed yet. Contact your club officer.";
  }
  return message;
}
