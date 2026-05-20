import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";

import { requireDistrictOfficer } from "@/lib/auth/session";
import { getClubById, listClubExecutives } from "@/lib/actions/clubs";
import { listClubMembers } from "@/lib/actions/club-members";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { ExecutivesTab } from "./executives-tab";
import { AddMemberDialog } from "@/app/dashboard/club/members/add-member-dialog";
import { formatColombo } from "@/lib/format";

export const metadata: Metadata = {
  title: "Club",
};

type Params = Promise<{ id: string }>;

export default async function DistrictClubDetailPage({
  params,
}: {
  params: Params;
}) {
  await requireDistrictOfficer();
  const { id } = await params;
  const [club, executives, members] = await Promise.all([
    getClubById(id),
    listClubExecutives(id),
    listClubMembers(id, { includeInactive: true }),
  ]);

  if (!club) notFound();

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 mb-3 text-muted-foreground"
      >
        <Link href="/dashboard/district/clubs">
          <ArrowLeft className="size-4" />
          All clubs
        </Link>
      </Button>

      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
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
              District club
            </p>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {club.name}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>/{club.slug}</span>
              {club.chartered ? <span>· Chartered {club.chartered}</span> : null}
              {club.zone ? <span>· Zone {club.zone}</span> : null}
              {club.region ? <span>· Region {club.region}</span> : null}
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
            </div>
          </div>
        </div>
        <Button asChild variant="outline">
          <Link href={`/dashboard/district/clubs/${id}/edit`}>
            <Pencil className="size-4" />
            Edit
          </Link>
        </Button>
      </header>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="mb-6 w-full justify-start gap-1 overflow-x-auto bg-transparent p-0">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="executives">
            Executives ({executives.length})
          </TabsTrigger>
          <TabsTrigger value="members">Members ({members.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="m-0">
          {club.banner_url ? (
            <div className="mb-4 overflow-hidden rounded-xl border bg-background">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={club.banner_url}
                alt=""
                className="aspect-[3/1] w-full object-cover"
              />
            </div>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="Members" value={members.length.toString()} />
            <Stat label="Executives" value={executives.length.toString()} />
            <Stat
              label="Chartered"
              value={club.chartered ? club.chartered.toString() : "—"}
            />
          </div>
        </TabsContent>

        <TabsContent value="executives" className="m-0">
          <ExecutivesTab clubId={id} executives={executives} />
        </TabsContent>

        <TabsContent value="members" className="m-0">
          <div className="mb-3 flex flex-col gap-2 rounded-xl border bg-background px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold tracking-tight">
                {members.length} member{members.length === 1 ? "" : "s"}
              </p>
              <p className="text-xs text-muted-foreground">
                Members are usually added by the club&apos;s officers from
                their own dashboard. District officers can add directly here.
              </p>
            </div>
            <AddMemberDialog clubId={id} />
          </div>
          {members.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-muted/30 px-6 py-12 text-center">
              <p className="text-sm font-medium">No members yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Add the first member using the button above.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border bg-background">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Member</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>NIC</TableHead>
                    <TableHead>MyLCI</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {members.map((m) => {
                    const initials =
                      m.name
                        ?.split(/\s+/)
                        .map((p) => p[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase() ?? "?";
                    return (
                      <TableRow key={m.id}>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <Avatar className="size-7">
                              {m.avatar_url ? (
                                <AvatarImage src={m.avatar_url} alt="" />
                              ) : null}
                              <AvatarFallback className="text-[10px]">
                                {initials}
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-medium">{m.name ?? "—"}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {m.email ?? "—"}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {m.nic ?? "—"}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {m.mylci_id ?? "—"}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatColombo(m.created_at, "d MMM yyyy")}
                        </TableCell>
                        <TableCell>
                          {m.is_active === false ? (
                            <Badge variant="outline">Inactive</Badge>
                          ) : m.temp_password_changed === false ? (
                            <Badge
                              variant="outline"
                              className="border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                            >
                              Temp password
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            >
                              Active
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>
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
