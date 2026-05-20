"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PAYMENT_STATUSES } from "@/lib/validators/payments";

const STATUS_LABELS: Record<string, string> = {
  all: "All statuses",
  pending: "Pending review",
  verified: "Verified",
  rejected: "Rejected",
};

type Option = { id: string; name: string };

export function PaymentsFilters({
  events,
  clubs,
}: {
  events: Option[];
  clubs: Option[];
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [search, setSearch] = useState(params.get("q") ?? "");
  const [, startTransition] = useTransition();

  useEffect(() => {
    setSearch(params.get("q") ?? "");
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

  function onSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    update({ q: search.trim() || undefined });
  }

  const status = params.get("status") ?? "all";
  const eventId = params.get("event_id") ?? "all";
  const clubId = params.get("club_id") ?? "all";
  const hasActive = !!(
    params.get("status") ||
    params.get("event_id") ||
    params.get("club_id") ||
    params.get("q")
  );

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <form
        onSubmit={onSearchSubmit}
        className="relative flex-1 lg:max-w-sm"
        role="search"
      >
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by event, club, payer, reference…"
          className="pl-9"
        />
      </form>

      <div className="flex flex-wrap items-center gap-2">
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
            {PAYMENT_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {STATUS_LABELS[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={eventId}
          onValueChange={(v) =>
            update({ event_id: v === "all" ? undefined : v })
          }
        >
          <SelectTrigger className="w-[200px]">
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
          value={clubId}
          onValueChange={(v) =>
            update({ club_id: v === "all" ? undefined : v })
          }
        >
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Club" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All clubs</SelectItem>
            {clubs.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasActive ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch("");
              startTransition(() => router.replace("?", { scroll: false }));
            }}
          >
            <X className="size-4" />
            Clear
          </Button>
        ) : null}
      </div>
    </div>
  );
}
