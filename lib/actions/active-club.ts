"use server";

import { revalidatePath } from "next/cache";
import {
  clearActiveClubCookie,
  setActiveClubCookie,
} from "@/lib/auth/active-club";
import type { ActionResult } from "./auth";

export async function switchActiveClub(
  clubId: string,
): Promise<ActionResult> {
  const ok = await setActiveClubCookie(clubId);
  if (!ok) {
    return {
      ok: false,
      error: "You don't have an executive role in that club.",
    };
  }
  revalidatePath("/dashboard/club", "layout");
  return { ok: true, data: undefined };
}

export async function clearActiveClub(): Promise<ActionResult> {
  await clearActiveClubCookie();
  revalidatePath("/dashboard/club", "layout");
  return { ok: true, data: undefined };
}
