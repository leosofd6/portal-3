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

const ENTITIES = [
  "payment",
  "event",
  "member",
  "club",
  "executive",
  "announcement",
] as const;

const ENTITY_LABELS: Record<string, string> = {
  all: "All entities",
  payment: "Payment",
  event: "Event",
  member: "Member",
  club: "Club",
  executive: "Executive",
  announcement: "Announcement",
};

export function AuditFilters() {
  const router = useRouter();
  const params = useSearchParams();
  const [actor, setActor] = useState(params.get("actor") ?? "");
  const [, startTransition] = useTransition();

  useEffect(() => {
    setActor(params.get("actor") ?? "");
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
    update({ actor: actor.trim() || undefined });
  }

  const entity = params.get("entity") ?? "all";
  const hasActive = !!(params.get("entity") || params.get("actor"));

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <form
        onSubmit={onSubmit}
        className="relative flex-1 lg:max-w-sm"
        role="search"
      >
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={actor}
          onChange={(e) => setActor(e.target.value)}
          placeholder="Search by actor name or email…"
          className="pl-9"
        />
      </form>

      <div className="flex items-center gap-2">
        <Select
          value={entity}
          onValueChange={(v) =>
            update({ entity: v === "all" ? undefined : v })
          }
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Entity" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{ENTITY_LABELS.all}</SelectItem>
            {ENTITIES.map((e) => (
              <SelectItem key={e} value={e}>
                {ENTITY_LABELS[e]}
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
              setActor("");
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
