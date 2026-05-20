import type { Metadata } from "next";
import { CheckCircle2, Clock, Mail, XCircle } from "lucide-react";

import { requireDistrictOfficer } from "@/lib/auth/session";
import { listRecentEmailSends } from "@/lib/actions/email-observability";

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

export const metadata: Metadata = {
  title: "Email observability",
};

export default async function EmailsObservabilityPage() {
  await requireDistrictOfficer();
  const rows = await listRecentEmailSends();

  const sent = rows.filter((r) => r.sent).length;
  const pending = rows.length - sent;

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          District · System
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Email observability
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Latest 50 event registrations and whether the confirmation email made
          it out. Sends are idempotent — replays for the same registration
          short-circuit if a Resend id is already on file.
        </p>
      </header>

      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        <Stat label="Total" value={rows.length.toString()} icon={<Mail className="size-4" />} />
        <Stat
          label="Sent"
          value={sent.toString()}
          icon={<CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />}
        />
        <Stat
          label="Awaiting"
          value={pending.toString()}
          icon={<Clock className="size-4 text-amber-600 dark:text-amber-400" />}
        />
      </section>

      <section className="mt-8 rounded-xl border bg-background">
        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
            <Mail className="size-7 text-muted-foreground" />
            <p className="text-sm font-medium">No registrations yet</p>
            <p className="max-w-md text-sm text-muted-foreground">
              Once club officers register members for events the confirmation
              emails will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Registered</TableHead>
                  <TableHead>Member</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Sent at</TableHead>
                  <TableHead>Resend id</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.registration_id}>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {formatColombo(r.created_at, "d MMM yyyy, h:mm a")}
                    </TableCell>
                    <TableCell>
                      <p className="font-medium">{r.member_name ?? "—"}</p>
                      {r.member_email ? (
                        <p className="text-xs text-muted-foreground">
                          {r.member_email}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-sm">{r.event_name ?? "—"}</TableCell>
                    <TableCell>
                      {r.sent ? (
                        <Badge
                          variant="outline"
                          className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        >
                          <CheckCircle2 className="size-3" />
                          Sent
                        </Badge>
                      ) : r.resend_id ? (
                        <Badge
                          variant="outline"
                          className="border-destructive/40 bg-destructive/10 text-destructive"
                        >
                          <XCircle className="size-3" />
                          Stuck
                        </Badge>
                      ) : (
                        <Badge variant="outline">
                          <Clock className="size-3" />
                          Awaiting
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {r.sent_at ? formatColombo(r.sent_at, "d MMM, h:mm a") : "—"}
                    </TableCell>
                    <TableCell className="font-mono text-[11px] text-muted-foreground">
                      {r.resend_id ?? "—"}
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

function Stat({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border bg-background p-5">
      <p className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
    </div>
  );
}
