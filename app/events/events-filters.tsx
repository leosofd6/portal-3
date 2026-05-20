"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const SCOPE_LABELS: Record<string, string> = {
  upcoming: "Upcoming",
  past: "Past",
  all: "All",
};

export function PublicEventsFilters() {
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

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    update({ q: search.trim() || undefined });
  }

  const scope = params.get("scope") ?? "upcoming";

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <form
        onSubmit={onSubmit}
        className="relative flex-1 lg:max-w-sm"
        role="search"
      >
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search events by name…"
          className="pl-9"
        />
      </form>

      <Select
        value={scope}
        onValueChange={(v) =>
          update({ scope: v === "upcoming" ? undefined : v })
        }
      >
        <SelectTrigger className="w-[160px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="upcoming">{SCOPE_LABELS.upcoming}</SelectItem>
          <SelectItem value="past">{SCOPE_LABELS.past}</SelectItem>
          <SelectItem value="all">{SCOPE_LABELS.all}</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
