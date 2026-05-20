import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Plus } from "lucide-react";

import { requireDistrictOfficer } from "@/lib/auth/session";
import { listClubs } from "@/lib/actions/clubs";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = {
  title: "Clubs",
};

export default async function DistrictClubsPage() {
  await requireDistrictOfficer();
  const clubs = await listClubs();

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            District
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Clubs
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Manage the clubs in the district, assign their executives, and
            review their member counts.
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/district/clubs/new">
            <Plus className="size-4" />
            New club
          </Link>
        </Button>
      </header>

      <section className="mt-8 rounded-xl border bg-background">
        {clubs.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[260px]">Club</TableHead>
                  <TableHead>Chartered</TableHead>
                  <TableHead>Zone</TableHead>
                  <TableHead>Region</TableHead>
                  <TableHead className="text-right">Members</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[120px] text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clubs.map((club) => (
                  <TableRow key={club.id}>
                    <TableCell>
                      <Link
                        href={`/dashboard/district/clubs/${club.id}`}
                        className="flex flex-col gap-0.5 hover:underline"
                      >
                        <span className="font-medium leading-tight">
                          {club.name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          /{club.slug}
                        </span>
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {club.chartered ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {club.zone ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {club.region ?? "—"}
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium">
                      {club.member_count}
                    </TableCell>
                    <TableCell>
                      {club.is_active ? (
                        <Badge
                          variant="outline"
                          className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        >
                          Active
                        </Badge>
                      ) : (
                        <Badge variant="outline">Inactive</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild size="sm" variant="ghost">
                        <Link href={`/dashboard/district/clubs/${club.id}`}>
                          Open
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
      <Building2 className="size-8 text-muted-foreground" />
      <p className="text-sm font-medium">No clubs yet</p>
      <p className="max-w-md text-sm text-muted-foreground">
        Add the first club to begin assigning executives and onboarding members.
      </p>
      <Button asChild className="mt-3">
        <Link href="/dashboard/district/clubs/new">
          <Plus className="size-4" />
          Add first club
        </Link>
      </Button>
    </div>
  );
}
