"use client";

import { useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  PUBLICATION_TYPES,
  PUBLICATION_TYPE_LABELS,
} from "@/lib/validators/publications";

export function PublicationTypeFilter({
  paramName = "type",
}: {
  paramName?: string;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [, startTransition] = useTransition();

  const value = params.get(paramName) ?? "all";

  function onChange(next: string) {
    const merged = new URLSearchParams(params.toString());
    if (next === "all") merged.delete(paramName);
    else merged.set(paramName, next);
    startTransition(() => {
      router.replace(`?${merged.toString()}`, { scroll: false });
    });
  }

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-[180px]">
        <SelectValue placeholder="Type" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All types</SelectItem>
        {PUBLICATION_TYPES.map((t) => (
          <SelectItem key={t} value={t}>
            {PUBLICATION_TYPE_LABELS[t]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
