"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronsUpDown, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { switchActiveClub } from "@/lib/actions/active-club";

export type ClubSwitcherOption = {
  clubId: string;
  name: string;
  role: string | null;
};

export function ClubSwitcher({
  active,
  options,
}: {
  active: string;
  options: ClubSwitcherOption[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const activeOption =
    options.find((o) => o.clubId === active) ?? options[0] ?? null;

  function onSwitch(clubId: string) {
    if (clubId === active) return;
    startTransition(async () => {
      const result = await switchActiveClub(clubId);
      if (result.ok) {
        toast.success("Switched club");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={pending}>
          {pending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <span className="truncate">{activeOption?.name ?? "Select club"}</span>
          )}
          <ChevronsUpDown className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel>Switch club</DropdownMenuLabel>
        {options.map((option) => {
          const isActive = option.clubId === active;
          return (
            <DropdownMenuItem
              key={option.clubId}
              onSelect={() => onSwitch(option.clubId)}
              className="flex items-start justify-between gap-2"
            >
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-medium">
                  {option.name}
                </span>
                {option.role ? (
                  <span className="text-xs text-muted-foreground">
                    {option.role}
                  </span>
                ) : null}
              </div>
              {isActive ? <Check className="size-4 text-foreground" /> : null}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
