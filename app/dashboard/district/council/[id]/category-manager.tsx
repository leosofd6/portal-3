"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDown,
  ArrowUp,
  Loader2,
  Pencil,
  Plus,
  Tag,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  createCategory,
  deleteCategory,
  reorderCategories,
  updateCategory,
  type CategoryRow,
} from "@/lib/actions/council";
import {
  categoryInputSchema,
  toSlug,
  type CategoryInput,
} from "@/lib/validators/council";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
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

const DEFAULTS: CategoryInput = {
  name: "",
  slug: "",
  display_order: 0,
  is_active: true,
};

export function CategoryManager({
  councilId,
  categories,
}: {
  councilId: string;
  categories: CategoryRow[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [reorderPending, startReorder] = useTransition();

  function move(index: number, delta: -1 | 1) {
    const next = [...categories];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    startReorder(async () => {
      const result = await reorderCategories(
        councilId,
        next.map((c) => c.id),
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
          <h3 className="text-sm font-semibold tracking-tight">Categories</h3>
          <p className="text-sm text-muted-foreground">
            Groups members on the public council page.
          </p>
        </div>
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus className="size-4" />
          Add category
        </Button>
      </div>

      {categories.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-muted/30 px-6 py-10 text-center text-sm text-muted-foreground">
          No categories yet. Add at least one (e.g. &ldquo;Top officers&rdquo;)
          to group members.
        </div>
      ) : (
        <ul className="grid gap-2">
          {categories.map((category, index) => (
            <li
              key={category.id}
              className="flex items-center gap-3 rounded-xl border bg-background px-4 py-3"
            >
              <Tag className="size-4 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{category.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  /{category.slug}
                </p>
              </div>
              {!category.is_active ? (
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
                  disabled={
                    index === categories.length - 1 || reorderPending
                  }
                  aria-label="Move down"
                >
                  <ArrowDown className="size-3.5" />
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  onClick={() => setEditing(category)}
                  aria-label="Edit category"
                >
                  <Pencil className="size-3.5" />
                </Button>
                <CategoryDeleteButton
                  category={category}
                  councilId={councilId}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      <CategoryFormDialog
        open={creating}
        onOpenChange={setCreating}
        councilId={councilId}
        category={null}
        nextOrder={categories.length}
      />
      <CategoryFormDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        councilId={councilId}
        category={editing}
      />
    </div>
  );
}

function CategoryFormDialog({
  open,
  onOpenChange,
  councilId,
  category,
  nextOrder,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  councilId: string;
  category: CategoryRow | null;
  nextOrder?: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [slugTouched, setSlugTouched] = useState(false);

  const initial: CategoryInput = category
    ? {
        name: category.name,
        slug: category.slug,
        display_order: category.display_order,
        is_active: category.is_active,
      }
    : { ...DEFAULTS, display_order: nextOrder ?? 0 };

  const form = useForm<CategoryInput>({
    resolver: zodResolver(categoryInputSchema),
    defaultValues: initial,
  });

  useEffect(() => {
    if (open) {
      form.reset(initial);
      setSlugTouched(Boolean(category?.slug));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, category?.id]);

  function onSubmit(values: CategoryInput) {
    startTransition(async () => {
      const result = category
        ? await updateCategory(category.id, councilId, values)
        : await createCategory(councilId, values);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(category ? "Category saved" : "Category added");
      onOpenChange(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {category ? "Edit category" : "Add category"}
          </DialogTitle>
          <DialogDescription>
            Categories group members on the public council page.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            id="category-form"
            onSubmit={form.handleSubmit(onSubmit)}
            className="grid gap-4"
            noValidate
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Top officers"
                      disabled={pending}
                      value={field.value}
                      onChange={(e) => {
                        field.onChange(e.target.value);
                        if (!slugTouched) {
                          form.setValue("slug", toSlug(e.target.value));
                        }
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="slug"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Slug</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="top-officers"
                      disabled={pending}
                      {...field}
                      onChange={(e) => {
                        setSlugTouched(true);
                        field.onChange(e);
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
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
                        Show on the public council page
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Uncheck to hide the whole category.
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
            onClick={() => onOpenChange(false)}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button form="category-form" type="submit" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving…
              </>
            ) : category ? (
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

function CategoryDeleteButton({
  category,
  councilId,
}: {
  category: CategoryRow;
  councilId: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  function onDelete() {
    startTransition(async () => {
      const result = await deleteCategory(category.id, councilId);
      if (result.ok) {
        toast.success("Category removed");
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
          aria-label="Delete category"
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
          <AlertDialogTitle>Delete &ldquo;{category.name}&rdquo;?</AlertDialogTitle>
          <AlertDialogDescription>
            Members in this category will lose their grouping (the category
            link becomes null). They&apos;ll still be listed.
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
