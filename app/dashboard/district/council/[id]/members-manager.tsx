"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Users2,
} from "lucide-react";
import { toast } from "sonner";

import {
  deleteMember,
  reorderMembers,
  type MemberRow,
} from "@/lib/actions/council";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

type Category = { id: string; name: string };

export function MembersManager({
  councilId,
  members,
  categories,
}: {
  councilId: string;
  members: MemberRow[];
  categories: Category[];
}) {
  const router = useRouter();
  const [reorderPending, startReorder] = useTransition();

  const categoryName = new Map<string, string>();
  for (const c of categories) categoryName.set(c.id, c.name);

  function move(index: number, delta: -1 | 1) {
    const next = [...members];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    startReorder(async () => {
      const result = await reorderMembers(
        councilId,
        next.map((m) => m.id),
      );
      if (result.ok) {
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between rounded-xl border bg-background px-5 py-3">
        <div>
          <h3 className="text-sm font-semibold tracking-tight">Members</h3>
          <p className="text-sm text-muted-foreground">
            The people listed on the public council page, ordered top to bottom.
          </p>
        </div>
        <Button asChild size="sm">
          <Link
            href={`/dashboard/district/council/${councilId}/members/new`}
          >
            <Plus className="size-4" />
            Add member
          </Link>
        </Button>
      </div>

      {members.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed bg-muted/30 px-6 py-12 text-center">
          <Users2 className="size-7 text-muted-foreground" />
          <p className="text-sm font-medium">No members yet</p>
          <p className="max-w-md text-sm text-muted-foreground">
            Add at least one (e.g. the District President) to start populating
            the public council page.
          </p>
        </div>
      ) : (
        <ul className="grid gap-2">
          {members.map((member, index) => {
            const initials = member.name
              .split(/\s+/)
              .map((p) => p[0])
              .slice(0, 2)
              .join("")
              .toUpperCase();
            return (
              <li
                key={member.id}
                className="flex items-center gap-3 rounded-xl border bg-background px-4 py-3"
              >
                <Avatar className="size-10">
                  {member.photo_url ? (
                    <AvatarImage src={member.photo_url} alt="" />
                  ) : null}
                  <AvatarFallback className="text-xs">{initials}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{member.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {member.position_title ?? "—"}
                    {member.category_id
                      ? ` · ${categoryName.get(member.category_id) ?? "Uncategorised"}`
                      : ""}
                  </p>
                </div>
                {!member.is_active ? (
                  <Badge variant="outline">Hidden</Badge>
                ) : null}
                <div className="flex items-center gap-0.5">
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    onClick={() => move(index, -1)}
                    disabled={index === 0 || reorderPending}
                    aria-label="Move up"
                  >
                    <ArrowUp className="size-3.5" />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    onClick={() => move(index, 1)}
                    disabled={index === members.length - 1 || reorderPending}
                    aria-label="Move down"
                  >
                    <ArrowDown className="size-3.5" />
                  </Button>
                  <Button
                    asChild
                    size="icon-sm"
                    variant="ghost"
                    aria-label="Edit member"
                  >
                    <Link
                      href={`/dashboard/district/council/${councilId}/members/${member.id}/edit`}
                    >
                      <Pencil className="size-3.5" />
                    </Link>
                  </Button>
                  <MemberDeleteButton member={member} councilId={councilId} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function MemberDeleteButton({
  member,
  councilId,
}: {
  member: MemberRow;
  councilId: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  function onDelete() {
    startTransition(async () => {
      const result = await deleteMember(member.id, councilId);
      if (result.ok) {
        toast.success("Member removed");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          size="icon-sm"
          variant="ghost"
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          disabled={pending}
          aria-label="Delete member"
        >
          {pending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Trash2 className="size-3.5" />
          )}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Remove &ldquo;{member.name}&rdquo;?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Removes them from this council. Their linked user account isn&apos;t
            affected.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Keep</AlertDialogCancel>
          <AlertDialogAction onClick={onDelete} disabled={pending}>
            Remove
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
