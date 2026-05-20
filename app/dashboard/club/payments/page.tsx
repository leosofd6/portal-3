import type { Metadata } from "next";
import Link from "next/link";
import { CreditCard, Plus } from "lucide-react";

import { requireUser } from "@/lib/auth/session";
import { getActiveClubInfo } from "@/lib/auth/active-club";
import { listPaymentsForActiveClub } from "@/lib/actions/payments";
import { PAYMENT_METHOD_LABELS } from "@/lib/validators/payments";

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

export const metadata: Metadata = {
  title: "Payments",
};

export default async function ClubPaymentsPage() {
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
            Payments
          </h1>
        </header>
        <div className="mt-8 flex flex-col items-center gap-2 rounded-xl border border-dashed bg-muted/30 px-6 py-16 text-center">
          <CreditCard className="size-7 text-muted-foreground" />
          <p className="text-sm font-medium">
            You&apos;re not assigned to any club
          </p>
        </div>
      </div>
    );
  }

  const rows = await listPaymentsForActiveClub();

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Club
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Payments
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Submit a bulk payment proof for pending registrations, then track
            the verification status here.
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/club/payments/new">
            <Plus className="size-4" />
            New payment
          </Link>
        </Button>
      </header>

      <section className="mt-8 rounded-xl border bg-background">
        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
            <CreditCard className="size-7 text-muted-foreground" />
            <p className="text-sm font-medium">No payments yet</p>
            <p className="max-w-md text-sm text-muted-foreground">
              Once you submit a bulk payment for some of your registrations,
              it&apos;ll show up here pending review.
            </p>
            <Button asChild className="mt-3">
              <Link href="/dashboard/club/payments/new">
                <Plus className="size-4" />
                Submit a payment
              </Link>
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Reference</TableHead>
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
                      {formatColombo(r.created_at, "d MMM yyyy, h:mm a")}
                    </TableCell>
                    <TableCell className="text-sm">{r.event_name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {r.method ? PAYMENT_METHOD_LABELS[r.method] : "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {r.reference ?? "—"}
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
                        <Link href={`/dashboard/club/payments/${r.id}`}>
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
