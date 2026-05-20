import type { Metadata } from "next";
import { History } from "lucide-react";

import { requireDistrictOfficer } from "@/lib/auth/session";
import { listAuditLog } from "@/lib/actions/audit";
import type { AuditEntity } from "@/lib/audit";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatColombo } from "@/lib/format";

import { AuditFilters } from "./audit-filters";

export const metadata: Metadata = {
  title: "Audit log",
};

type SearchParams = Promise<{
  entity?: string;
  actor?: string;
}>;

const VALID_ENTITIES = new Set([
  "payment",
  "event",
  "member",
  "club",
  "executive",
  "announcement",
]);

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requireDistrictOfficer();
  const raw = await searchParams;

  const entity =
    raw.entity && VALID_ENTITIES.has(raw.entity)
      ? (raw.entity as AuditEntity)
      : "all";

  const rows = await listAuditLog({
    entity,
    actor: raw.actor,
  });

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          District · System
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Audit log
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          A chronological record of important writes — payments, events,
          members, clubs, executives, announcements. Showing the latest 200.
        </p>
      </header>

      <section className="mt-8 rounded-xl border bg-background">
        <div className="border-b px-5 py-4">
          <AuditFilters />
        </div>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
            <History className="size-7 text-muted-foreground" />
            <p className="text-sm font-medium">No activity yet</p>
            <p className="max-w-md text-sm text-muted-foreground">
              Once district officers verify payments, create events or assign
              executives, the activity will show here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>Actor</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead className="min-w-[200px]">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const actorName = row.actor_name ?? row.actor_email ?? "—";
                  const initials = actorName
                    .split(/\s+/)
                    .map((p) => p[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase();
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {formatColombo(row.created_at, "d MMM yyyy, h:mm a")}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Avatar className="size-7">
                            <AvatarFallback className="text-[10px]">
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex min-w-0 flex-col leading-tight">
                            <span className="truncate text-sm font-medium">
                              {actorName}
                            </span>
                            {row.actor_email &&
                            row.actor_name !== row.actor_email ? (
                              <span className="truncate text-xs text-muted-foreground">
                                {row.actor_email}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono text-[11px]">
                          {row.action}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{row.entity}</span>
                        {row.entity_id ? (
                          <p className="font-mono text-[11px] text-muted-foreground">
                            {row.entity_id.slice(0, 8)}…
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {Object.keys(row.metadata).length === 0 ? (
                          "—"
                        ) : (
                          <pre className="m-0 whitespace-pre-wrap break-words font-mono text-[11px] leading-5">
                            {JSON.stringify(row.metadata, null, 0).slice(
                              0,
                              200,
                            )}
                          </pre>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </div>
  );
}
