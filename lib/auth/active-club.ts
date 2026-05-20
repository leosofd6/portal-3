import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";

import {
  getCurrentClubExecRoles,
  type ClubExecRow,
} from "./session";

const COOKIE_NAME = "active_club_id";
// 30 days. The cookie is informational — server still re-validates every read.
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

// Returns the club the officer is currently acting on.
//
// Algorithm:
//   1. Read the cookie. If it matches one of their club_executives rows, use it.
//   2. Otherwise fall back to their most recent club_executives row.
//   3. Return null if they hold no executive role.
//
// The exec list and the lookup are React-cached per request.
export const getActiveClubInfo = cache(
  async (): Promise<{
    clubId: string | null;
    execs: ClubExecRow[];
  }> => {
    const execs = await getCurrentClubExecRoles();
    if (execs.length === 0) return { clubId: null, execs: [] };

    const store = await cookies();
    const cookieValue = store.get(COOKIE_NAME)?.value ?? null;

    const matched = cookieValue
      ? execs.find((row) => row.club_id === cookieValue)
      : undefined;
    if (matched) return { clubId: matched.club_id, execs };

    return { clubId: execs[0].club_id, execs };
  },
);

// Server Action helper: switch which club the officer is acting on.
// Validates the new id is one they hold an exec role for.
export async function setActiveClubCookie(clubId: string): Promise<boolean> {
  const execs = await getCurrentClubExecRoles();
  const allowed = execs.some((row) => row.club_id === clubId);
  if (!allowed) return false;

  const store = await cookies();
  store.set(COOKIE_NAME, clubId, {
    maxAge: COOKIE_MAX_AGE,
    path: "/",
    sameSite: "lax",
    httpOnly: false,
  });
  return true;
}

export async function clearActiveClubCookie(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}
