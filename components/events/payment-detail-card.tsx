import {
  CalendarDays,
  CreditCard,
  FileBadge,
  StickyNote,
  User2,
} from "lucide-react";

import type { PaymentDetail } from "@/lib/actions/payments";
import { PAYMENT_METHOD_LABELS } from "@/lib/validators/payments";
import { TransactionStatusBadge } from "@/components/events/transaction-status-badge";
import { Separator } from "@/components/ui/separator";
import { formatColombo, formatLKR } from "@/lib/format";

// Shared card showing all the immutable info about a payment_transaction.
// Used by both club and district detail pages.
export function PaymentDetailCard({
  detail,
  showClubColumn = false,
}: {
  detail: PaymentDetail;
  showClubColumn?: boolean;
}) {
  return (
    <div className="rounded-xl border bg-background">
      <div className="flex flex-col gap-3 border-b px-6 py-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Payment transaction
          </p>
          <h2 className="mt-0.5 text-lg font-semibold tracking-tight">
            {detail.event_name}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Submitted {formatColombo(detail.created_at)}
            {showClubColumn && detail.club_name
              ? ` · ${detail.club_name}`
              : ""}
          </p>
        </div>
        <TransactionStatusBadge status={detail.status} />
      </div>

      <div className="grid gap-6 px-6 py-5 sm:grid-cols-2 lg:grid-cols-3">
        <Detail
          icon={<CreditCard className="size-4" />}
          label="Amount"
          value={`${formatLKR(detail.amount)}`}
        />
        <Detail
          icon={<FileBadge className="size-4" />}
          label="Method"
          value={
            detail.method ? PAYMENT_METHOD_LABELS[detail.method] : "—"
          }
        />
        <Detail
          icon={<FileBadge className="size-4" />}
          label="Reference"
          value={detail.reference ?? "—"}
        />
        <Detail
          icon={<CalendarDays className="size-4" />}
          label="Paid at"
          value={formatColombo(detail.paid_at)}
        />
        <Detail
          icon={<User2 className="size-4" />}
          label="Payer"
          value={detail.payer_name ?? detail.payer_email ?? "—"}
        />
        <Detail
          icon={<User2 className="size-4" />}
          label="Coverage"
          value={`${detail.registration_count} registration${
            detail.registration_count === 1 ? "" : "s"
          }`}
        />
        {detail.server_computed_total ? (
          <Detail
            icon={<CreditCard className="size-4" />}
            label="Server-computed total"
            value={formatLKR(detail.server_computed_total)}
          />
        ) : null}
        {detail.status === "verified" && detail.verified_at ? (
          <Detail
            icon={<CalendarDays className="size-4" />}
            label="Verified at"
            value={formatColombo(detail.verified_at)}
          />
        ) : null}
      </div>

      {detail.notes ? (
        <>
          <Separator />
          <div className="px-6 py-4">
            <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              <StickyNote className="size-3.5" />
              Notes from the officer
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm">{detail.notes}</p>
          </div>
        </>
      ) : null}

      {detail.rejection_reason ? (
        <>
          <Separator />
          <div className="px-6 py-4">
            <p className="text-xs font-medium uppercase tracking-wider text-destructive">
              Reason for rejection
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-destructive">
              {detail.rejection_reason}
            </p>
          </div>
        </>
      ) : null}
    </div>
  );
}

function Detail({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </p>
      <p className="mt-1 text-sm leading-6">{value}</p>
    </div>
  );
}
