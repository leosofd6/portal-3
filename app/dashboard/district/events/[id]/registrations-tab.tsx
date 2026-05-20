"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Download,
  Loader2,
  Search,
  Trash2,
  UserCheck,
  UserX,
} from "lucide-react";
import { toast } from "sonner";

import {
  cancelRegistration,
  checkInRegistration,
  uncheckInRegistration,
} from "@/lib/actions/event-registrations";
import {
  REGISTRATION_PAYMENT_STATUSES,
  type RegistrationPaymentStatus,
} from "@/lib/validators/registrations";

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

import { PaymentStatusBadge } from "@/components/events/payment-status-badge";
import { formatColombo } from "@/lib/format";

export type DistrictRegistrationRow = {
  id: string;
  user_id: string;
  member_name: string | null;
  member_email: string | null;
  club_name: string | null;
  payment_status: RegistrationPaymentStatus;
  is_early_bird: boolean;
  check_in_time: string | null;
  created_at: string;
};

type Props = {
  eventName: string;
  rows: DistrictRegistrationRow[];
};

export function DistrictRegistrationsTab({ eventName, rows }: Props) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [checkedIn, setCheckedIn] = useState<string>("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (status !== "all" && r.payment_status !== status) return false;
      if (checkedIn === "yes" && !r.check_in_time) return false;
      if (checkedIn === "no" && r.check_in_time) return false;
      if (!q) return true;
      return (
        (r.member_name?.toLowerCase().includes(q) ?? false) ||
        (r.member_email?.toLowerCase().includes(q) ?? false) ||
        (r.club_name?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [rows, search, status, checkedIn]);

  function downloadCsv() {
    const headers = [
      "Member",
      "Email",
      "Club",
      "Tier",
      "Payment status",
      "Checked in at",
      "Registered at",
    ];
    const lines = [headers.join(",")];
    for (const r of filtered) {
      const row = [
        csvCell(r.member_name ?? ""),
        csvCell(r.member_email ?? ""),
        csvCell(r.club_name ?? ""),
        r.is_early_bird ? "Early bird" : "Regular",
        r.payment_status,
        r.check_in_time ? formatColombo(r.check_in_time) : "",
        formatColombo(r.created_at),
      ];
      lines.push(row.join(","));
    }
    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${eventName.replace(/[^a-z0-9-]+/gi, "_")}-registrations.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="rounded-xl border bg-background">
      <div className="flex flex-col gap-3 border-b px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by member, email or club…"
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {REGISTRATION_PAYMENT_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s[0].toUpperCase() + s.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={checkedIn} onValueChange={setCheckedIn}>
            <SelectTrigger className="w-[170px]">
              <SelectValue placeholder="Check-in" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any check-in</SelectItem>
              <SelectItem value="yes">Checked in</SelectItem>
              <SelectItem value="no">Not checked in</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="sm"
            onClick={downloadCsv}
            disabled={filtered.length === 0}
          >
            <Download className="size-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <p className="text-sm font-medium">No registrations to show</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {rows.length === 0
              ? "No clubs have registered members yet."
              : "Try clearing the filters."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Club</TableHead>
                <TableHead>Tier</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Checked in</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead className="w-[130px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((row) => (
                <DistrictRow
                  key={row.id}
                  row={row}
                  onChanged={() => router.refresh()}
                />
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

function DistrictRow({
  row,
  onChanged,
}: {
  row: DistrictRegistrationRow;
  onChanged: () => void;
}) {
  const [pending, startTransition] = useTransition();

  const initials = row.member_name
    ? row.member_name
        .split(/\s+/)
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "?";

  function onToggleCheckIn() {
    startTransition(async () => {
      const result = row.check_in_time
        ? await uncheckInRegistration(row.id)
        : await checkInRegistration(row.id);
      if (result.ok) {
        toast.success(row.check_in_time ? "Check-in removed" : "Checked in");
        onChanged();
      } else {
        toast.error(result.error);
      }
    });
  }

  function onCancel() {
    startTransition(async () => {
      const result = await cancelRegistration(row.id);
      if (result.ok) {
        toast.success("Registration cancelled");
        onChanged();
      } else {
        toast.error(result.error);
      }
    });
  }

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
      <TableCell className="text-sm text-muted-foreground">
        {row.club_name ?? "—"}
      </TableCell>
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
        <div className="flex items-center justify-end gap-1">
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={onToggleCheckIn}
            disabled={pending}
            aria-label={row.check_in_time ? "Remove check-in" : "Check in"}
            title={row.check_in_time ? "Remove check-in" : "Check in"}
          >
            {pending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : row.check_in_time ? (
              <UserX className="size-4" />
            ) : (
              <UserCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
            )}
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                size="icon-sm"
                variant="ghost"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                aria-label="Cancel registration"
                disabled={pending}
              >
                <Trash2 className="size-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Cancel this registration?</AlertDialogTitle>
                <AlertDialogDescription>
                  This removes the registration from the event. Linked payment
                  transactions are not changed; verify any refund flow separately.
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
        </div>
      </TableCell>
    </TableRow>
  );
}

function csvCell(value: string): string {
  if (value === "") return "";
  // Quote if value contains a comma, quote or newline; escape inner quotes.
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}
