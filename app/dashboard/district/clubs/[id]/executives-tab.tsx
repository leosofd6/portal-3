"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2, UsersRound } from "lucide-react";
import { toast } from "sonner";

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

import { removeExecutive, type ClubExecutive } from "@/lib/actions/clubs";
import { AssignExecutiveDialog } from "./assign-executive-dialog";

type Props = {
  clubId: string;
  executives: ClubExecutive[];
};

export function ExecutivesTab({ clubId, executives }: Props) {
  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between rounded-xl border bg-background px-6 py-4">
        <div>
          <h3 className="text-sm font-semibold tracking-tight">Executives</h3>
          <p className="text-sm text-muted-foreground">
            People who can manage this club&apos;s members and registrations.
          </p>
        </div>
        <AssignExecutiveDialog clubId={clubId} />
      </div>

      {executives.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed bg-muted/30 px-6 py-12 text-center">
          <UsersRound className="size-7 text-muted-foreground" />
          <p className="text-sm font-medium">No executives assigned</p>
          <p className="max-w-md text-sm text-muted-foreground">
            Assign a club president or secretary so they can sign in and add
            members.
          </p>
        </div>
      ) : (
        <ul className="grid gap-2">
          {executives.map((exec) => (
            <ExecutiveRow key={exec.id} clubId={clubId} exec={exec} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ExecutiveRow({
  clubId,
  exec,
}: {
  clubId: string;
  exec: ClubExecutive;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function onRemove() {
    startTransition(async () => {
      const result = await removeExecutive(exec.id, clubId);
      if (result.ok) {
        toast.success("Executive removed");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  const name = exec.user?.name ?? exec.user?.email ?? exec.user_id;
  const email = exec.user?.email ?? "";
  const initials = name
    ? name
        .split(/\s+/)
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "?";

  return (
    <li className="flex items-center justify-between rounded-xl border bg-background px-5 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar className="size-9">
          {exec.user?.avatar_url ? (
            <AvatarImage src={exec.user.avatar_url} alt="" />
          ) : null}
          <AvatarFallback className="text-xs">{initials}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-sm font-medium">{name}</span>
          {email ? (
            <span className="truncate text-xs text-muted-foreground">
              {email}
            </span>
          ) : null}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="outline">{exec.role ?? exec.leo_role ?? "Executive"}</Badge>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              size="icon-sm"
              variant="ghost"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              aria-label="Remove executive"
              disabled={pending}
            >
              {pending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Trash2 className="size-4" />
              )}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove this executive?</AlertDialogTitle>
              <AlertDialogDescription>
                They&apos;ll lose officer access to this club immediately. Their
                user account is not affected.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={pending}>Keep</AlertDialogCancel>
              <AlertDialogAction onClick={onRemove} disabled={pending}>
                Remove
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </li>
  );
}
