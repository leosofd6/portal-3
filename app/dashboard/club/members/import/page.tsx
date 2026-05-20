import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Users2 } from "lucide-react";

import { requireUser } from "@/lib/auth/session";
import { getActiveClubInfo } from "@/lib/auth/active-club";

import { Button } from "@/components/ui/button";
import { ImportForm } from "./import-form";

export const metadata: Metadata = {
  title: "Import members",
};

export default async function ImportMembersPage() {
  await requireUser();
  const { clubId } = await getActiveClubInfo();

  if (!clubId) {
    return (
      <div className="w-full px-6 py-8 lg:px-10">
        <header>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Club
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Import members
          </h1>
        </header>
        <div className="mt-8 flex flex-col items-center gap-2 rounded-xl border border-dashed bg-muted/30 px-6 py-16 text-center">
          <Users2 className="size-7 text-muted-foreground" />
          <p className="text-sm font-medium">
            You&apos;re not assigned to any club
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 mb-3 text-muted-foreground"
      >
        <Link href="/dashboard/club/members">
          <ArrowLeft className="size-4" />
          Back to members
        </Link>
      </Button>

      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Club
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Import members from CSV
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Bulk-add members in one go. Each row creates an auth account and a
          profile linked to your active club.
        </p>
      </header>

      <div className="mt-8">
        <ImportForm clubId={clubId} />
      </div>
    </div>
  );
}
