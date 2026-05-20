"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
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
import { EVENT_STATUSES } from "@/lib/validators/events";

const STATUS_LABELS: Record<string, string> = {
  all: "All statuses",
  draft: "Draft",
  published: "Published",
  closed: "Closed",
  cancelled: "Cancelled",
};

const PUBLISH_LABELS: Record<string, string> = {
  all: "Any visibility",
  yes: "On public site",
  no: "Hidden from public",
};

export function EventsFilters() {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const [search, setSearch] = useState(params.get("q") ?? "");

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
  const webPublish = params.get("web_publish") ?? "all";
  const hasActive = !!(
    params.get("status") ||
    params.get("web_publish") ||
    params.get("q") ||
    params.get("from") ||
    params.get("to")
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
          name="q"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search events by name…"
          className="pl-9"
          disabled={pending}
        />
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={status}
          onValueChange={(value) =>
            update({ status: value === "all" ? undefined : value })
          }
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{STATUS_LABELS.all}</SelectItem>
            {EVENT_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {STATUS_LABELS[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={webPublish}
          onValueChange={(value) =>
            update({ web_publish: value === "all" ? undefined : value })
          }
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Public visibility" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{PUBLISH_LABELS.all}</SelectItem>
            <SelectItem value="yes">{PUBLISH_LABELS.yes}</SelectItem>
            <SelectItem value="no">{PUBLISH_LABELS.no}</SelectItem>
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
