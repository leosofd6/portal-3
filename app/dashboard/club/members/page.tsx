import type { Metadata } from "next";
import Link from "next/link";
import { FileUp, Users2 } from "lucide-react";

import { requireUser } from "@/lib/auth/session";
import { getActiveClubInfo } from "@/lib/auth/active-club";
import { getClubById } from "@/lib/actions/clubs";
import { listClubMembers } from "@/lib/actions/club-members";

import { Button } from "@/components/ui/button";
import { AddMemberDialog } from "./add-member-dialog";
import { MembersTable } from "./members-table";

export const metadata: Metadata = {
  title: "Members",
};

type SearchParams = Promise<{ q?: string }>;

export default async function ClubMembersPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requireUser();
  const { q } = await searchParams;

  const { clubId } = await getActiveClubInfo();
  if (!clubId) {
    return (
      <div className="w-full px-6 py-8 lg:px-10">
        <header>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Club
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Members
          </h1>
        </header>
        <div className="mt-8 flex flex-col items-center gap-2 rounded-xl border border-dashed bg-muted/30 px-6 py-16 text-center">
          <Users2 className="size-7 text-muted-foreground" />
          <p className="text-sm font-medium">
            You&apos;re not assigned to any club
          </p>
          <p className="max-w-md text-sm text-muted-foreground">
            Ask a district officer to assign you as a club executive first.
          </p>
        </div>
      </div>
    );
  }

  const [club, members] = await Promise.all([
    getClubById(clubId),
    listClubMembers(clubId, { search: q, includeInactive: true }),
  ]);

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Club
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Members
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            {club?.name ?? "Active club"} — {members.length} member
            {members.length === 1 ? "" : "s"} on file.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/club/members/import">
              <FileUp className="size-4" />
              Import CSV
            </Link>
          </Button>
          <AddMemberDialog clubId={clubId} />
        </div>
      </header>

      <section className="mt-8 rounded-xl border bg-background">
        <MembersTable clubId={clubId} members={members} />
      </section>
    </div>
  );
}
