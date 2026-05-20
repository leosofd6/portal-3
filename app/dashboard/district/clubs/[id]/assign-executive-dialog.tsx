"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search, UserPlus } from "lucide-react";
import { toast } from "sonner";

import {
  assignExecutive,
  searchUserProfiles,
  type UserSearchHit,
} from "@/lib/actions/clubs";
import { LEO_EXEC_ROLES } from "@/lib/validators/clubs";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const ROLE_LABELS: Record<string, string> = {
  club_president: "President",
  club_vice_president: "Vice President",
  club_secretary: "Secretary",
  club_treasurer: "Treasurer",
  club_membership_chair: "Membership Chair",
  club_service_chair: "Service Chair",
};

export function AssignExecutiveDialog({ clubId }: { clubId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<UserSearchHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<UserSearchHit | null>(null);
  const [leoRole, setLeoRole] = useState<string>(LEO_EXEC_ROLES[0]);
  const [roleLabel, setRoleLabel] = useState<string>(ROLE_LABELS[LEO_EXEC_ROLES[0]]);
  const [submitting, startTransition] = useTransition();
  const debouncer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset state every time the dialog is opened.
  useEffect(() => {
    if (open) {
      setQuery("");
      setHits([]);
      setPicked(null);
      setLeoRole(LEO_EXEC_ROLES[0]);
      setRoleLabel(ROLE_LABELS[LEO_EXEC_ROLES[0]]);
    }
  }, [open]);

  // Debounced search.
  useEffect(() => {
    if (debouncer.current) clearTimeout(debouncer.current);
    if (query.trim().length < 2) {
      setHits([]);
      return;
    }
    debouncer.current = setTimeout(async () => {
      setSearching(true);
      try {
        const results = await searchUserProfiles(query);
        setHits(results);
      } finally {
        setSearching(false);
      }
    }, 250);
    return () => {
      if (debouncer.current) clearTimeout(debouncer.current);
    };
  }, [query]);

  function onSelectLeoRole(value: string) {
    setLeoRole(value);
    // Auto-fill the human-readable label so the officer rarely has to touch it.
    if (ROLE_LABELS[value]) setRoleLabel(ROLE_LABELS[value]);
  }

  function onSubmit() {
    if (!picked) {
      toast.error("Pick a user first");
      return;
    }
    startTransition(async () => {
      const result = await assignExecutive({
        club_id: clubId,
        user_id: picked.id,
        role: roleLabel,
        leo_role: leoRole,
      });
      if (result.ok) {
        toast.success("Executive assigned");
        setOpen(false);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  const initials = useMemo(() => {
    const base = picked?.name || picked?.email || "";
    return base
      ? base
          .split(/\s+/)
          .map((p) => p[0])
          .slice(0, 2)
          .join("")
          .toUpperCase()
      : "?";
  }, [picked]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <UserPlus className="size-4" />
          Assign executive
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Assign club executive</DialogTitle>
          <DialogDescription>
            Search an existing user by name, email, NIC or MyLCI ID, then pick
            their role.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Type to search…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPicked(null);
              }}
              className="pl-9"
            />
          </div>

          {query.trim().length >= 2 ? (
            <div className="max-h-56 overflow-y-auto rounded-md border bg-background">
              {searching ? (
                <div className="flex items-center gap-2 px-3 py-3 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" />
                  Searching…
                </div>
              ) : hits.length === 0 ? (
                <div className="px-3 py-3 text-sm text-muted-foreground">
                  No matches. Make sure the user has a{" "}
                  <code>user_profiles</code> row.
                </div>
              ) : (
                <ul className="divide-y">
                  {hits.map((hit) => {
                    const isActive = picked?.id === hit.id;
                    return (
                      <li key={hit.id}>
                        <button
                          type="button"
                          onClick={() => setPicked(hit)}
                          className={cn(
                            "flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-muted",
                            isActive && "bg-muted",
                          )}
                        >
                          <div className="flex min-w-0 flex-col">
                            <span className="truncate font-medium">
                              {hit.name ?? hit.email ?? hit.id}
                            </span>
                            <span className="truncate text-xs text-muted-foreground">
                              {hit.email ?? "—"}
                              {hit.nic ? ` · NIC ${hit.nic}` : ""}
                              {hit.mylci_id ? ` · MyLCI ${hit.mylci_id}` : ""}
                            </span>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : null}

          {picked ? (
            <div className="flex items-center gap-3 rounded-md border bg-muted/30 px-3 py-2.5">
              <Avatar className="size-8">
                <AvatarFallback className="text-xs">{initials}</AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-medium">
                  {picked.name ?? picked.email}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {picked.email ?? ""}
                </span>
              </div>
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label>Leo role</Label>
              <Select value={leoRole} onValueChange={onSelectLeoRole}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LEO_EXEC_ROLES.map((r) => (
                    <SelectItem key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="role-label">Display label</Label>
              <Input
                id="role-label"
                value={roleLabel}
                onChange={(e) => setRoleLabel(e.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button onClick={onSubmit} disabled={submitting || !picked}>
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Assigning…
              </>
            ) : (
              "Assign"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
