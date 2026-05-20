"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, Loader2, Pencil } from "lucide-react";
import { toast } from "sonner";

import {
  createAnnouncement,
  updateAnnouncement,
} from "@/lib/actions/announcements";
import {
  announcementInputSchema,
  ANNOUNCEMENT_STATUSES,
  ANNOUNCEMENT_STATUS_LABELS,
  type AnnouncementInput,
} from "@/lib/validators/announcements";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { Markdown } from "@/components/markdown";

type Props = {
  mode: "create" | "edit";
  announcementId?: string;
  initial?: Partial<AnnouncementInput>;
};

const DEFAULTS: AnnouncementInput = {
  title: "",
  content: "",
  status: "draft",
};

export function AnnouncementForm({ mode, announcementId, initial }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [view, setView] = useState<"write" | "preview">("write");

  const form = useForm<AnnouncementInput>({
    resolver: zodResolver(announcementInputSchema),
    defaultValues: { ...DEFAULTS, ...initial },
  });

  function onSubmit(values: AnnouncementInput) {
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createAnnouncement(values)
          : await updateAnnouncement(announcementId as string, values);

      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(
        mode === "create" ? "Announcement created" : "Announcement saved",
      );
      router.push("/dashboard/district/announcements");
    });
  }

  const content = form.watch("content");

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-8" noValidate>
        <section className="grid gap-5 rounded-xl border bg-background p-6">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input
                    placeholder="District meeting moved to Saturday"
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
            name="content"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between">
                  <FormLabel>Content</FormLabel>
                  <div className="flex items-center gap-1 rounded-md border bg-muted/30 p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setView("write")}
                      className={`flex items-center gap-1.5 rounded px-2 py-1 transition-colors ${
                        view === "write"
                          ? "bg-background font-medium shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Pencil className="size-3.5" />
                      Write
                    </button>
                    <button
                      type="button"
                      onClick={() => setView("preview")}
                      className={`flex items-center gap-1.5 rounded px-2 py-1 transition-colors ${
                        view === "preview"
                          ? "bg-background font-medium shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Eye className="size-3.5" />
                      Preview
                    </button>
                  </div>
                </div>
                {view === "write" ? (
                  <FormControl>
                    <Textarea
                      rows={12}
                      placeholder="**Markdown** is supported. Add links, lists, headings, even tables."
                      disabled={pending}
                      {...field}
                    />
                  </FormControl>
                ) : (
                  <div className="min-h-[240px] rounded-md border bg-muted/20 p-4">
                    {content?.trim() ? (
                      <Markdown source={content} />
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Nothing to preview yet.
                      </p>
                    )}
                  </div>
                )}
                <FormDescription>
                  Markdown only. Inline HTML is stripped before rendering.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </section>

        <section className="grid gap-5 rounded-xl border bg-background p-6">
          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Status</FormLabel>
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={pending}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {ANNOUNCEMENT_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {ANNOUNCEMENT_STATUS_LABELS[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>
                  Drafts are hidden. Published shows on the public homepage and
                  as the dashboard banner. Archived hides without deleting.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </section>

        <Separator />

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => router.back()}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving…
              </>
            ) : mode === "create" ? (
              "Create announcement"
            ) : (
              "Save changes"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
