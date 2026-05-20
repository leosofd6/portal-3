"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Image as ImageIcon, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";

import { createEvent, updateEvent } from "@/lib/actions/events";
import {
  EVENT_STATUSES,
  eventInputSchema,
  type EventInput,
  type EventStatus,
} from "@/lib/validators/events";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";

type Props = {
  mode: "create" | "edit";
  eventId?: string;
  initial?: Partial<EventInput>;
};

const STATUS_LABELS: Record<EventStatus, string> = {
  draft: "Draft",
  published: "Published",
  closed: "Closed",
  cancelled: "Cancelled",
};

const DEFAULTS: EventInput = {
  name: "",
  description: "",
  event_date: "",
  event_time: "",
  location: "",
  organizer: "",
  contact_info: "",
  banner_url: "",
  status: "draft",
  web_publish: false,
};

export function EventForm({ mode, eventId, initial }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<EventInput>({
    resolver: zodResolver(eventInputSchema),
    defaultValues: { ...DEFAULTS, ...initial },
  });

  function onSubmit(values: EventInput) {
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createEvent(values)
          : await updateEvent(eventId as string, values);

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      const targetId =
        mode === "create" ? (result.data as { id: string }).id : eventId;
      toast.success(mode === "create" ? "Event created" : "Event saved");
      router.push(`/dashboard/district/events/${targetId}`);
    });
  }

  async function onPickBanner(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Pick an image file");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Banner must be 8 MB or smaller");
      return;
    }

    setUploading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
      const path = `${eventId ?? "new"}/${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("event-banners")
        .upload(path, file, {
          cacheControl: "3600",
          upsert: true,
          contentType: file.type,
        });

      if (uploadError) {
        toast.error(`Upload failed: ${uploadError.message}`);
        return;
      }

      const { data } = supabase.storage
        .from("event-banners")
        .getPublicUrl(path);
      form.setValue("banner_url", data.publicUrl, {
        shouldDirty: true,
        shouldValidate: true,
      });
      toast.success("Banner uploaded");
    } finally {
      setUploading(false);
    }
  }

  const banner = form.watch("banner_url");

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="grid gap-8"
        noValidate
      >
        <section className="grid gap-5 rounded-xl border bg-background p-6">
          <h2 className="text-base font-semibold tracking-tight">Basics</h2>

          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Event name</FormLabel>
                <FormControl>
                  <Input
                    placeholder="District Convention 2026"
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
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Textarea
                    rows={6}
                    placeholder="Markdown allowed."
                    disabled={pending}
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  Shown on the public event page when web publish is on.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="event_date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Event date &amp; time</FormLabel>
                  <FormControl>
                    <Input
                      type="datetime-local"
                      disabled={pending}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Times are Asia/Colombo (UTC+5:30).
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="event_time"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Display time (optional)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="6:30 PM doors / 7:00 PM start"
                      disabled={pending}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Free-form text shown on the event card.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Location</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="BMICH, Colombo"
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
              name="organizer"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Organizer</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="District Organizing Committee"
                      disabled={pending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="contact_info"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Contact info</FormLabel>
                <FormControl>
                  <Textarea
                    rows={2}
                    placeholder="events@district306d6.lk · +94 11 234 5678"
                    disabled={pending}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </section>

        <section className="grid gap-5 rounded-xl border bg-background p-6">
          <h2 className="text-base font-semibold tracking-tight">Banner</h2>

          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="flex aspect-[3/1] w-full max-w-sm items-center justify-center overflow-hidden rounded-md border bg-muted/30">
              {banner ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={banner}
                  alt="Banner preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-1 text-xs text-muted-foreground">
                  <ImageIcon className="size-5" />
                  <span>No banner yet</span>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading || pending}
              >
                {uploading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Uploading…
                  </>
                ) : (
                  <>
                    <Upload className="size-4" />
                    Upload banner
                  </>
                )}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onPickBanner}
              />
              <p className="text-xs text-muted-foreground">
                Recommended 1500×500. JPG or PNG, up to 8 MB. Bucket:{" "}
                <code>event-banners</code>.
              </p>
              {banner ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="self-start"
                  onClick={() =>
                    form.setValue("banner_url", "", { shouldDirty: true })
                  }
                  disabled={pending}
                >
                  Remove banner
                </Button>
              ) : null}
            </div>
          </div>
        </section>

        <section className="grid gap-5 rounded-xl border bg-background p-6">
          <h2 className="text-base font-semibold tracking-tight">
            Visibility &amp; status
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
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
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {EVENT_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {STATUS_LABELS[s]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Drafts are invisible to clubs. Cancelled events flip off the
                    public site automatically.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="web_publish"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Public site</FormLabel>
                  <div className="mt-1 flex items-center gap-3 rounded-md border bg-muted/20 px-3 py-2.5">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={(v) => field.onChange(v === true)}
                        disabled={pending}
                      />
                    </FormControl>
                    <div className="leading-tight">
                      <p className="text-sm font-medium">
                        Show on the public site
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Visible at /events when on and status is published.
                      </p>
                    </div>
                  </div>
                </FormItem>
              )}
            />
          </div>
        </section>

        <Separator />

        <div className="flex flex-wrap justify-end gap-2">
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
              "Create event"
            ) : (
              "Save changes"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
