import type { Metadata } from "next";
import Link from "next/link";
import { Bell, Plus } from "lucide-react";

import { requireDistrictOfficer } from "@/lib/auth/session";
import { listAllAnnouncements } from "@/lib/actions/announcements";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AnnouncementStatusBadge } from "@/components/announcements/announcement-status-badge";
import { formatColombo } from "@/lib/format";

import { AnnouncementRowActions } from "./row-actions";

export const metadata: Metadata = {
  title: "Announcements",
};

export default async function AnnouncementsPage() {
  await requireDistrictOfficer();
  const rows = await listAllAnnouncements();

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            District
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Announcements
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Markdown-formatted updates for the district. Published ones show on
            the public homepage and as a banner on the club dashboard.
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/district/announcements/new">
            <Plus className="size-4" />
            New announcement
          </Link>
        </Button>
      </header>

      <section className="mt-8 rounded-xl border bg-background">
        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
            <Bell className="size-7 text-muted-foreground" />
            <p className="text-sm font-medium">No announcements yet</p>
            <p className="max-w-md text-sm text-muted-foreground">
              Post the first one to communicate with clubs at scale.
            </p>
            <Button asChild className="mt-3">
              <Link href="/dashboard/district/announcements/new">
                <Plus className="size-4" />
                Write the first announcement
              </Link>
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[260px]">Title</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="w-[60px] text-right"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <Link
                        href={`/dashboard/district/announcements/${row.id}/edit`}
                        className="font-medium hover:underline"
                      >
                        {row.title}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <AnnouncementStatusBadge status={row.status} />
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatColombo(row.created_at, "d MMM yyyy, h:mm a")}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {row.updated_at === row.created_at
                        ? "—"
                        : formatColombo(row.updated_at, "d MMM yyyy, h:mm a")}
                    </TableCell>
                    <TableCell className="text-right">
                      <AnnouncementRowActions id={row.id} title={row.title} />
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
