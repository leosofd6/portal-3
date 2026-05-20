"use client";

import { useTransition } from "react";
import { LogOut, UserCircle2 } from "lucide-react";
import Link from "next/link";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { signOut } from "@/lib/actions/auth";

type Props = {
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
  roleLabel: string | null;
};

export function UserMenu({ name, email, avatarUrl, roleLabel }: Props) {
  const [pending, startTransition] = useTransition();

  const initials = (() => {
    const base = name?.trim() || email || "";
    if (!base) return "?";
    return base
      .split(/\s+/)
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  })();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex items-center gap-2.5 rounded-md px-1.5 py-1 text-left transition-colors hover:bg-muted aria-expanded:bg-muted"
        aria-label="Open user menu"
      >
        <Avatar className="size-8">
          {avatarUrl ? <AvatarImage src={avatarUrl} alt="" /> : null}
          <AvatarFallback className="text-xs">{initials}</AvatarFallback>
        </Avatar>
        <div className="hidden flex-col leading-tight sm:flex">
          <span className="text-sm font-medium">{name ?? email ?? "Account"}</span>
          {roleLabel ? (
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
              {roleLabel}
            </span>
          ) : null}
        </div>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="flex flex-col">
          <span className="text-sm font-medium">{name ?? "Account"}</span>
          <span className="text-xs text-muted-foreground">{email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/dashboard/profile" className="flex items-center gap-2">
            <UserCircle2 className="size-4" />
            <span>Profile</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={pending}
          onSelect={(event) => {
            event.preventDefault();
            startTransition(async () => {
              await signOut();
            });
          }}
          className="text-destructive focus:text-destructive"
        >
          <LogOut className="size-4" />
          <span>{pending ? "Signing out…" : "Sign out"}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
