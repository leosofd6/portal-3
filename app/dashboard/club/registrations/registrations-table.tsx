"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

import { cancelRegistration } from "@/lib/actions/event-registrations";
import { PaymentStatusBadge } from "@/components/events/payment-status-badge";
import {
  REGISTRATION_PAYMENT_STATUSES,
  type RegistrationPaymentStatus,
} from "@/lib/validators/registrations";
import { formatColombo } from "@/lib/format";

export type RegistrationRow = {
  id: string;
  event_id: string;
  event_name: string;
  user_id: string;
  member_name: string | null;
  member_email: string | null;
  club_name: string | null;
  payment_status: RegistrationPaymentStatus;
  is_early_bird: boolean;
  check_in_time: string | null;
  created_at: string;
};

export type EventOption = { id: string; name: string };

const STATUS_LABELS: Record<string, string> = {
  all: "All statuses",
  pending: "Pending",
  submitted: "Submitted",
  verified: "Verified",
  rejected: "Rejected",
};

const CHECKIN_LABELS: Record<string, string> = {
  all: "Any check-in",
  yes: "Checked in",
  no: "Not checked in",
};

type Props = {
  rows: RegistrationRow[];
  events: EventOption[];
  showClubColumn?: boolean;
};

export function RegistrationsTable({
  rows,
  events,
  showClubColumn = false,
}: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const [searchValue, setSearchValue] = useState(params.get("q") ?? "");
  const [, startTransition] = useTransition();

  useEffect(() => {
    setSearchValue(params.get("q") ?? "");
  }, [params]);

  function update(next: Record<string, string | undefined>) {
    const merged = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(next)) {
      if (!value) merged.delete(key);
      else merged.set(key, value);
    }
    startTransition(() => {
      router.replace(`?${merged.toString()}`, { scroll: false });
    });
  }

  function applySearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    update({ q: searchValue.trim() || undefined });
  }

  const status = params.get("status") ?? "all";
  const checkedIn = params.get("checked_in") ?? "all";
  const eventId = params.get("event_id") ?? "all";

  const totals = useMemo(() => {
    const acc = {
      pending: 0,
      submitted: 0,
      verified: 0,
      rejected: 0,
    } as Record<RegistrationPaymentStatus, number>;
    for (const row of rows) acc[row.payment_status] += 1;
    return acc;
  }, [rows]);

  return (
    <>
      <div className="flex flex-col gap-3 border-b px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <form
          onSubmit={applySearch}
          className="relative flex-1 lg:max-w-sm"
          role="search"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder="Search by member, event or club…"
            className="pl-9"
          />
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={eventId}
            onValueChange={(v) =>
              update({ event_id: v === "all" ? undefined : v })
            }
          >
            <SelectTrigger className="w-[220px]">
              <SelectValue placeholder="Event" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All events</SelectItem>
              {events.map((e) => (
                <SelectItem key={e.id} value={e.id}>
                  {e.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={status}
            onValueChange={(v) =>
              update({ status: v === "all" ? undefined : v })
            }
          >
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{STATUS_LABELS.all}</SelectItem>
              {REGISTRATION_PAYMENT_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {STATUS_LABELS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={checkedIn}
            onValueChange={(v) =>
              update({ checked_in: v === "all" ? undefined : v })
            }
          >
            <SelectTrigger className="w-[170px]">
              <SelectValue placeholder="Check-in" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{CHECKIN_LABELS.all}</SelectItem>
              <SelectItem value="yes">{CHECKIN_LABELS.yes}</SelectItem>
              <SelectItem value="no">{CHECKIN_LABELS.no}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 border-b px-5 py-3 text-xs text-muted-foreground">
        <span>Showing {rows.length} row{rows.length === 1 ? "" : "s"}</span>
        <span>· {totals.pending} pending</span>
        <span>· {totals.submitted} submitted</span>
        <span>· {totals.verified} verified</span>
        <span>· {totals.rejected} rejected</span>
      </div>

      {rows.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <p className="text-sm font-medium">No registrations yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Register members for an event to populate this table.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Event</TableHead>
                {showClubColumn ? <TableHead>Club</TableHead> : null}
                <TableHead>Tier</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Checked in</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead className="w-[80px] text-right"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <Row key={row.id} row={row} showClub={showClubColumn} />
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}

function Row({ row, showClub }: { row: RegistrationRow; showClub: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const initials = row.member_name
    ? row.member_name
        .split(/\s+/)
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "?";

  function onCancel() {
    startTransition(async () => {
      const result = await cancelRegistration(row.id);
      if (result.ok) {
        toast.success("Registration cancelled");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  const canCancel = row.payment_status === "pending";

  return (
    <TableRow>
      <TableCell>
        <div className="flex items-center gap-2.5">
          <Avatar className="size-7">
            <AvatarFallback className="text-[10px]">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-col leading-tight">
            <span className="truncate font-medium">
              {row.member_name ?? "—"}
            </span>
            {row.member_email ? (
              <span className="truncate text-xs text-muted-foreground">
                {row.member_email}
              </span>
            ) : null}
          </div>
        </div>
      </TableCell>
      <TableCell className="text-sm">{row.event_name}</TableCell>
      {showClub ? (
        <TableCell className="text-sm text-muted-foreground">
          {row.club_name ?? "—"}
        </TableCell>
      ) : null}
      <TableCell>
        {row.is_early_bird ? (
          <Badge
            variant="outline"
            className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          >
            Early bird
          </Badge>
        ) : (
          <Badge variant="outline">Regular</Badge>
        )}
      </TableCell>
      <TableCell>
        <PaymentStatusBadge status={row.payment_status} />
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {row.check_in_time ? (
          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-3.5" />
            {formatColombo(row.check_in_time, "d MMM, h:mm a")}
          </span>
        ) : (
          "—"
        )}
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {formatColombo(row.created_at, "d MMM yyyy")}
      </TableCell>
      <TableCell className="text-right">
        {canCancel ? (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                size="icon-sm"
                variant="ghost"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                aria-label="Cancel registration"
                disabled={pending}
              >
                {pending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Trash2 className="size-4" />
                )}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Cancel this registration?</AlertDialogTitle>
                <AlertDialogDescription>
                  Only pending registrations can be cancelled. The member can be
                  re-registered later.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={pending}>Keep</AlertDialogCancel>
                <AlertDialogAction onClick={onCancel} disabled={pending}>
                  Cancel registration
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}
      </TableCell>
    </TableRow>
  );
}
