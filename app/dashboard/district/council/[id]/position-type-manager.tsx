"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  createPositionType,
  deletePositionType,
  updatePositionType,
  type PositionTypeRow,
} from "@/lib/actions/council";
import {
  positionTypeInputSchema,
  type PositionTypeInput,
} from "@/lib/validators/council";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

const DEFAULTS: PositionTypeInput = {
  type_name: "",
  sort: 0,
};

export function PositionTypeManager({
  councilId,
  positionTypes,
}: {
  councilId: string;
  positionTypes: PositionTypeRow[];
}) {
  const [editing, setEditing] = useState<PositionTypeRow | null>(null);
  const [creating, setCreating] = useState(false);

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between rounded-xl border bg-background px-5 py-3">
        <div>
          <h3 className="text-sm font-semibold tracking-tight">
            Position types
          </h3>
          <p className="text-sm text-muted-foreground">
            The job titles used by members (e.g. President, Vice President).
          </p>
        </div>
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus className="size-4" />
          Add position
        </Button>
      </div>

      {positionTypes.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-muted/30 px-6 py-10 text-center text-sm text-muted-foreground">
          No position types yet.
        </div>
      ) : (
        <ul className="grid gap-2">
          {positionTypes.map((position) => (
            <li
              key={position.id}
              className="flex items-center gap-3 rounded-xl border bg-background px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {position.type_name}
                </p>
                <p className="text-xs text-muted-foreground">
                  Sort {position.sort}
                </p>
              </div>
              <Button
                size="icon-sm"
                variant="ghost"
                onClick={() => setEditing(position)}
                aria-label="Edit position type"
              >
                <Pencil className="size-3.5" />
              </Button>
              <PositionDeleteButton position={position} councilId={councilId} />
            </li>
          ))}
        </ul>
      )}

      <PositionFormDialog
        open={creating}
        onOpenChange={setCreating}
        councilId={councilId}
        position={null}
        nextSort={positionTypes.length}
      />
      <PositionFormDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        councilId={councilId}
        position={editing}
      />
    </div>
  );
}

function PositionFormDialog({
  open,
  onOpenChange,
  councilId,
  position,
  nextSort,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  councilId: string;
  position: PositionTypeRow | null;
  nextSort?: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const initial: PositionTypeInput = position
    ? { type_name: position.type_name, sort: position.sort }
    : { ...DEFAULTS, sort: nextSort ?? 0 };

  const form = useForm<PositionTypeInput>({
    resolver: zodResolver(positionTypeInputSchema),
    defaultValues: initial,
  });

  useEffect(() => {
    if (open) form.reset(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, position?.id]);

  function onSubmit(values: PositionTypeInput) {
    startTransition(async () => {
      const result = position
        ? await updatePositionType(position.id, councilId, values)
        : await createPositionType(councilId, values);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(position ? "Position saved" : "Position added");
      onOpenChange(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {position ? "Edit position type" : "Add position type"}
          </DialogTitle>
          <DialogDescription>
            Reusable position titles for council members.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            id="position-form"
            onSubmit={form.handleSubmit(onSubmit)}
            className="grid gap-4"
            noValidate
          >
            <FormField
              control={form.control}
              name="type_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="District President"
                      disabled={pending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="sort"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Sort order</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      inputMode="numeric"
                      disabled={pending}
                      value={field.value ?? 0}
                      onChange={(e) =>
                        field.onChange(Number(e.target.value) || 0)
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button form="position-form" type="submit" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving…
              </>
            ) : position ? (
              "Save"
            ) : (
              "Add"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PositionDeleteButton({
  position,
  councilId,
}: {
  position: PositionTypeRow;
  councilId: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  function onDelete() {
    startTransition(async () => {
      const result = await deletePositionType(position.id, councilId);
      if (result.ok) {
        toast.success("Position removed");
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
          aria-label="Delete position type"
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
            Delete &ldquo;{position.type_name}&rdquo;?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Members assigned this position type will lose the link.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Keep</AlertDialogCancel>
          <AlertDialogAction onClick={onDelete} disabled={pending}>
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
