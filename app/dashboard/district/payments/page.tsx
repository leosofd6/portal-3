import type { Metadata } from "next";
import Link from "next/link";
import { CreditCard } from "lucide-react";

import { requireDistrictOfficer } from "@/lib/auth/session";
import { listAllPayments } from "@/lib/actions/payments";
import { listClubs } from "@/lib/actions/clubs";
import { listEvents } from "@/lib/actions/events";
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUSES,
  type PaymentStatus,
} from "@/lib/validators/payments";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TransactionStatusBadge } from "@/components/events/transaction-status-badge";
import { formatColombo, formatLKR } from "@/lib/format";

import { PaymentsFilters } from "./payments-filters";

export const metadata: Metadata = {
  title: "Payments",
};

type SearchParams = Promise<{
  q?: string;
  status?: string;
  event_id?: string;
  club_id?: string;
}>;

export default async function DistrictPaymentsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requireDistrictOfficer();
  const raw = await searchParams;

  const status =
    raw.status && (PAYMENT_STATUSES as readonly string[]).includes(raw.status)
      ? (raw.status as PaymentStatus)
      : "all";

  const [rows, eventList, clubList] = await Promise.all([
    listAllPayments({
      status,
      eventId: raw.event_id,
      clubId: raw.club_id,
      search: raw.q,
    }),
    listEvents(),
    listClubs(),
  ]);

  const events = eventList.map((e) => ({ id: e.id, name: e.name }));
  const clubs = clubList.map((c) => ({ id: c.id, name: c.name }));

  // Quick tallies for the heading.
  const totals = {
    pending: 0,
    verified: 0,
    rejected: 0,
  } as Record<PaymentStatus, number>;
  let pendingAmount = 0;
  let verifiedAmount = 0;
  for (const r of rows) {
    totals[r.status] += 1;
    if (r.status === "pending") pendingAmount += Number(r.amount);
    if (r.status === "verified") verifiedAmount += Number(r.amount);
  }

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            District
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Payments
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Review proofs from clubs and verify or reject. Rejecting moves
            registrations back to pending so the club can resubmit.
          </p>
        </div>
      </header>

      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        <Stat
          label="Pending review"
          value={totals.pending.toString()}
          sub={`${formatLKR(pendingAmount)} total`}
          tone="amber"
        />
        <Stat
          label="Verified"
          value={totals.verified.toString()}
          sub={`${formatLKR(verifiedAmount)} total`}
          tone="emerald"
        />
        <Stat
          label="Rejected"
          value={totals.rejected.toString()}
          sub="awaiting re-submit"
          tone="rose"
        />
      </section>

      <section className="mt-8 rounded-xl border bg-background">
        <div className="border-b px-5 py-4">
          <PaymentsFilters events={events} clubs={clubs} />
        </div>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
            <CreditCard className="size-7 text-muted-foreground" />
            <p className="text-sm font-medium">No payments match</p>
            <p className="max-w-md text-sm text-muted-foreground">
              {raw.status || raw.event_id || raw.club_id || raw.q
                ? "Try clearing your filters."
                : "Once a club submits a payment proof, it'll appear here."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Club</TableHead>
                  <TableHead>Payer</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Covers</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[100px] text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatColombo(r.created_at, "d MMM, h:mm a")}
                    </TableCell>
                    <TableCell className="text-sm">{r.event_name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {r.club_name ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {r.payer_name ?? r.payer_email ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {r.method ? PAYMENT_METHOD_LABELS[r.method] : "—"}
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium">
                      {formatLKR(r.amount)}
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">
                      {r.registration_count}
                    </TableCell>
                    <TableCell>
                      <TransactionStatusBadge status={r.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild size="sm" variant="ghost">
                        <Link
                          href={`/dashboard/district/payments/${r.id}`}
                        >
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

function Stat({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub: string;
  tone: "amber" | "emerald" | "rose";
}) {
  const colors: Record<typeof tone, string> = {
    amber: "border-amber-500/30 bg-amber-500/5",
    emerald: "border-emerald-500/30 bg-emerald-500/5",
    rose: "border-rose-500/30 bg-rose-500/5",
  };
  return (
    <div className={`rounded-xl border ${colors[tone]} p-5`}>
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-1.5 text-2xl font-semibold tracking-tight">{value}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}
