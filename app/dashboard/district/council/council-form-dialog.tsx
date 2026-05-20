"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, Pencil } from "lucide-react";
import { toast } from "sonner";

import { createCouncil, updateCouncil } from "@/lib/actions/council";
import {
  councilInputSchema,
  type CouncilInput,
} from "@/lib/validators/council";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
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
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

type Props = {
  mode: "create" | "edit";
  council?: {
    id: string;
    slug: string;
    start_year: number;
    end_year: number;
    is_active: boolean;
  };
};

const DEFAULT_YEAR = new Date().getUTCFullYear();
const DEFAULTS: CouncilInput = {
  slug: "",
  start_year: DEFAULT_YEAR,
  end_year: DEFAULT_YEAR + 1,
  is_active: true,
};

export function CouncilFormDialog({ mode, council }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const initial: CouncilInput =
    mode === "edit" && council
      ? {
          slug: council.slug,
          start_year: council.start_year,
          end_year: council.end_year,
          is_active: council.is_active,
        }
      : DEFAULTS;

  const form = useForm<CouncilInput>({
    resolver: zodResolver(councilInputSchema),
    defaultValues: initial,
  });

  useEffect(() => {
    if (open) form.reset(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function onSubmit(values: CouncilInput) {
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createCouncil(values)
          : await updateCouncil(council!.id, values);

      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(mode === "create" ? "Council created" : "Council saved");
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {mode === "create" ? (
          <Button>
            <Plus className="size-4" />
            New council
          </Button>
        ) : (
          <Button variant="outline" size="sm">
            <Pencil className="size-4" />
            Edit
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "New council" : "Edit council"}
          </DialogTitle>
          <DialogDescription>
            Councils run for one or two years (e.g. <code>2024-25</code>). Only
            one active council can cover a given year.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            id="council-form"
            onSubmit={form.handleSubmit(onSubmit)}
            className="grid gap-4"
            noValidate
          >
            <FormField
              control={form.control}
              name="slug"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Slug</FormLabel>
                  <FormControl>
                    <Input placeholder="2024-25" disabled={pending} {...field} />
                  </FormControl>
                  <FormDescription>
                    Lowercase letters, numbers, dashes.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="start_year"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start year</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        inputMode="numeric"
                        disabled={pending}
                        value={field.value ?? ""}
                        onChange={(e) =>
                          field.onChange(Number(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="end_year"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>End year</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        inputMode="numeric"
                        disabled={pending}
                        value={field.value ?? ""}
                        onChange={(e) =>
                          field.onChange(Number(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="is_active"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center gap-3 rounded-md border bg-muted/20 px-3 py-2.5">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={(v) => field.onChange(v === true)}
                        disabled={pending}
                      />
                    </FormControl>
                    <div className="leading-tight">
                      <p className="text-sm font-medium">
                        Active council
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Used by the public site and isDistrictOfficer checks.
                      </p>
                    </div>
                  </div>
                </FormItem>
              )}
            />
          </form>
        </Form>

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => setOpen(false)}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button form="council-form" type="submit" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving…
              </>
            ) : mode === "create" ? (
              "Create"
            ) : (
              "Save"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
