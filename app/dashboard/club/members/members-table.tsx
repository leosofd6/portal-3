"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Loader2,
  MoreHorizontal,
  Pencil,
  Search,
  UserMinus,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";

import {
  deactivateMember,
  reactivateMember,
  updateMember,
  type ClubMember,
} from "@/lib/actions/club-members";
import {
  updateMemberSchema,
  type UpdateMemberInput,
} from "@/lib/validators/clubs";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatColombo } from "@/lib/format";

export function MembersTable({
  clubId,
  members,
}: {
  clubId: string;
  members: ClubMember[];
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [searchValue, setSearchValue] = useState(params.get("q") ?? "");
  const [editing, setEditing] = useState<ClubMember | null>(null);
  const [, startTransition] = useTransition();

  useEffect(() => {
    setSearchValue(params.get("q") ?? "");
  }, [params]);

  function applySearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const merged = new URLSearchParams(params.toString());
    const v = searchValue.trim();
    if (v) merged.set("q", v);
    else merged.delete("q");
    startTransition(() => {
      router.replace(`?${merged.toString()}`, { scroll: false });
    });
  }

  return (
    <>
      <div className="flex flex-col gap-3 border-b px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <form
          onSubmit={applySearch}
          className="relative flex-1 lg:max-w-sm"
          role="search"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, email, NIC or MyLCI…"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            className="pl-9"
          />
        </form>
      </div>

      {members.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
          <UserPlus className="size-7 text-muted-foreground" />
          <p className="text-sm font-medium">No members match</p>
          <p className="max-w-md text-sm text-muted-foreground">
            Try clearing your search or add the first member to get started.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>NIC</TableHead>
                <TableHead>MyLCI</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[60px] text-right"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((m) => (
                <MemberRow
                  key={m.id}
                  clubId={clubId}
                  member={m}
                  onEdit={() => setEditing(m)}
                />
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <EditMemberDialog
        clubId={clubId}
        member={editing}
        onClose={() => setEditing(null)}
      />
    </>
  );
}

function MemberRow({
  clubId,
  member,
  onEdit,
}: {
  clubId: string;
  member: ClubMember;
  onEdit: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const initials = member.name
    ? member.name
        .split(/\s+/)
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "?";

  function onDeactivate() {
    startTransition(async () => {
      const result = await deactivateMember(clubId, member.id);
      if (result.ok) {
        toast.success("Member deactivated");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function onReactivate() {
    startTransition(async () => {
      const result = await reactivateMember(clubId, member.id);
      if (result.ok) {
        toast.success("Member reactivated");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <TableRow>
      <TableCell>
        <div className="flex items-center gap-2.5">
          <Avatar className="size-7">
            {member.avatar_url ? <AvatarImage src={member.avatar_url} alt="" /> : null}
            <AvatarFallback className="text-[10px]">{initials}</AvatarFallback>
          </Avatar>
          <span className="font-medium">{member.name ?? "—"}</span>
        </div>
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {member.email ?? "—"}
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {member.nic ?? "—"}
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {member.mylci_id ?? "—"}
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {member.role ?? "—"}
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {formatColombo(member.created_at, "d MMM yyyy")}
      </TableCell>
      <TableCell>
        {member.is_active === false ? (
          <Badge variant="outline">Inactive</Badge>
        ) : member.temp_password_changed === false ? (
          <Badge
            variant="outline"
            className="border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
          >
            Temp password
          </Badge>
        ) : (
          <Badge
            variant="outline"
            className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          >
            Active
          </Badge>
        )}
      </TableCell>
      <TableCell className="text-right">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon-sm" variant="ghost" disabled={pending}>
              {pending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <MoreHorizontal className="size-4" />
              )}
              <span className="sr-only">Actions</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem onSelect={onEdit}>
              <Pencil className="size-4" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {member.is_active === false ? (
              <DropdownMenuItem onSelect={onReactivate}>
                <UserPlus className="size-4" />
                Reactivate
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                onSelect={onDeactivate}
                className="text-destructive focus:text-destructive"
              >
                <UserMinus className="size-4" />
                Deactivate
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
}

function EditMemberDialog({
  clubId,
  member,
  onClose,
}: {
  clubId: string;
  member: ClubMember | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const form = useForm<UpdateMemberInput>({
    resolver: zodResolver(updateMemberSchema),
    defaultValues: {
      user_id: "",
      name: "",
      dob: "",
      mylci_id: "",
      role: "",
    },
  });

  useEffect(() => {
    if (member) {
      form.reset({
        user_id: member.id,
        name: member.name ?? "",
        dob: member.dob ?? "",
        mylci_id: member.mylci_id ?? "",
        role: member.role ?? "",
      });
    }
  }, [member, form]);

  function onSubmit(values: UpdateMemberInput) {
    startTransition(async () => {
      const result = await updateMember(clubId, values);
      if (result.ok) {
        toast.success("Member updated");
        onClose();
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <Dialog open={member !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit member</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form
            id="edit-member-form"
            onSubmit={form.handleSubmit(onSubmit)}
            className="grid gap-4"
            noValidate
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full name</FormLabel>
                  <FormControl>
                    <Input disabled={pending} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="dob"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date of birth</FormLabel>
                    <FormControl>
                      <Input type="date" disabled={pending} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="mylci_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>MyLCI ID</FormLabel>
                    <FormControl>
                      <Input disabled={pending} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role in club</FormLabel>
                  <FormControl>
                    <Input disabled={pending} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>

        {member ? (
          <div className="rounded-md border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
            Email and NIC are immutable. To change them, deactivate this member
            and add a new one.
          </div>
        ) : null}

        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button form="edit-member-form" type="submit" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving…
              </>
            ) : (
              "Save"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
