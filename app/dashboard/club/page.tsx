import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, Users2 } from "lucide-react";

import { requireUser } from "@/lib/auth/session";
import { getActiveClubInfo } from "@/lib/auth/active-club";
import {
  getClubById,
  listClubExecutives,
  type ClubRow,
} from "@/lib/actions/clubs";
import { listClubMembers } from "@/lib/actions/club-members";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ClubSwitcher,
  type ClubSwitcherOption,
} from "./club-switcher";

export const metadata: Metadata = {
  title: "My Club",
};

export default async function MyClubPage() {
  await requireUser();

  const { clubId, execs } = await getActiveClubInfo();

  if (!clubId) {
    return (
      <div className="w-full px-6 py-8 lg:px-10">
        <header>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Club
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            My Club
          </h1>
        </header>
        <div className="mt-8 flex flex-col items-center gap-2 rounded-xl border border-dashed bg-muted/30 px-6 py-16 text-center">
          <Building2 className="size-7 text-muted-foreground" />
          <p className="text-sm font-medium">
            You&apos;re not assigned to any club
          </p>
          <p className="max-w-md text-sm text-muted-foreground">
            A district officer needs to assign you as an executive of a club
            before this page populates.
          </p>
        </div>
      </div>
    );
  }

  const club = await getClubById(clubId);
  if (!club) {
    return (
      <div className="w-full px-6 py-8 lg:px-10">
        <p className="text-sm text-muted-foreground">
          That club seems to have been removed. Try switching to another.
        </p>
      </div>
    );
  }

  const [executives, members] = await Promise.all([
    listClubExecutives(club.id),
    listClubMembers(club.id),
  ]);

  // Build the switcher options from this user's exec rows. We need club names,
  // which means another tiny lookup if they're an exec in multiple clubs.
  const switcherOptions: ClubSwitcherOption[] = [];
  if (execs.length > 1) {
    const otherIds = execs
      .map((e) => e.club_id)
      .filter((id) => id !== club.id);
    const otherClubs = await Promise.all(otherIds.map(getClubById));
    const allClubs = [
      club,
      ...otherClubs.filter((c): c is ClubRow => Boolean(c)),
    ];
    for (const c of allClubs) {
      const exec = execs.find((e) => e.club_id === c.id);
      switcherOptions.push({
        clubId: c.id,
        name: c.name,
        role: exec?.role ?? exec?.leo_role ?? null,
      });
    }
  }

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="size-14 overflow-hidden rounded-md border bg-muted">
            {club.club_logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={club.club_logo}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : null}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Club
            </p>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {club.name}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>/{club.slug}</span>
              {club.chartered ? <span>· Chartered {club.chartered}</span> : null}
              {club.zone ? <span>· Zone {club.zone}</span> : null}
            </div>
          </div>
        </div>

        {switcherOptions.length > 1 ? (
          <ClubSwitcher active={club.id} options={switcherOptions} />
        ) : null}
      </header>

      {club.banner_url ? (
        <div className="mt-6 overflow-hidden rounded-xl border bg-background">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={club.banner_url}
            alt=""
            className="aspect-[3/1] w-full object-cover"
          />
        </div>
      ) : null}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Stat label="Members" value={members.length.toString()} />
        <Stat label="Executives" value={executives.length.toString()} />
        <Stat
          label="Chartered"
          value={club.chartered ? club.chartered.toString() : "—"}
        />
      </div>

      <section className="mt-8 rounded-xl border bg-background">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h3 className="text-sm font-semibold tracking-tight">Executives</h3>
            <p className="text-sm text-muted-foreground">
              People with officer access to this club.
            </p>
          </div>
        </div>
        {executives.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-muted-foreground">
            No executives assigned yet.
          </div>
        ) : (
          <ul className="divide-y">
            {executives.map((exec) => {
              const name = exec.user?.name ?? exec.user?.email ?? exec.user_id;
              const initials = (name ?? "?")
                .split(/\s+/)
                .map((p) => p[0])
                .slice(0, 2)
                .join("")
                .toUpperCase();
              return (
                <li
                  key={exec.id}
                  className="flex items-center justify-between gap-3 px-6 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar className="size-8">
                      {exec.user?.avatar_url ? (
                        <AvatarImage src={exec.user.avatar_url} alt="" />
                      ) : null}
                      <AvatarFallback className="text-xs">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-medium">
                        {name}
                      </span>
                      {exec.user?.email ? (
                        <span className="truncate text-xs text-muted-foreground">
                          {exec.user.email}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <Badge variant="outline">
                    {exec.role ?? exec.leo_role ?? "Executive"}
                  </Badge>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="mt-6 flex items-center justify-between rounded-xl border bg-background px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="grid size-9 place-items-center rounded-md border bg-muted/40">
            <Users2 className="size-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold tracking-tight">Members</h3>
            <p className="text-sm text-muted-foreground">
              Add, edit and import the people in your club.
            </p>
          </div>
        </div>
        <Button asChild>
          <Link href="/dashboard/club/members">
            Manage members
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-background p-5">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
    </div>
  );
}
