"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Image as ImageIcon, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";

import { createClub, updateClub } from "@/lib/actions/clubs";
import {
  clubInputSchema,
  toSlug,
  type ClubInput,
} from "@/lib/validators/clubs";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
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

type Props = {
  mode: "create" | "edit";
  clubId?: string;
  initial?: Partial<ClubInput>;
};

const DEFAULTS: ClubInput = {
  name: "",
  slug: "",
  club_logo: "",
  banner_url: "",
  chartered: undefined,
  zone: "",
  region: "",
  is_active: true,
};

export function ClubForm({ mode, clubId, initial }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState<"logo" | "banner" | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<ClubInput>({
    resolver: zodResolver(clubInputSchema),
    defaultValues: { ...DEFAULTS, ...initial },
  });

  const [slugTouched, setSlugTouched] = useState(
    mode === "edit" && !!initial?.slug,
  );

  function onNameChange(value: string) {
    form.setValue("name", value, { shouldDirty: true });
    if (!slugTouched) {
      form.setValue("slug", toSlug(value), { shouldDirty: true });
    }
  }

  function onSubmit(values: ClubInput) {
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createClub(values)
          : await updateClub(clubId as string, values);

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      const id =
        mode === "create" ? (result.data as { id: string }).id : clubId;
      toast.success(mode === "create" ? "Club created" : "Club saved");
      router.push(`/dashboard/district/clubs/${id}`);
    });
  }

  async function uploadImage(
    file: File,
    field: "club_logo" | "banner_url",
  ) {
    if (!file.type.startsWith("image/")) {
      toast.error("Pick an image file");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Image must be 8 MB or smaller");
      return;
    }

    const which = field === "club_logo" ? "logo" : "banner";
    setUploading(which);
    try {
      const supabase = createSupabaseBrowserClient();
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
      const path = `${clubId ?? "new"}/${field}-${Date.now()}.${ext}`;
      const bucket = field === "club_logo" ? "club-logos" : "club-banners";

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(path, file, {
          cacheControl: "3600",
          upsert: true,
          contentType: file.type,
        });
      if (uploadError) {
        toast.error(`Upload failed: ${uploadError.message}`);
        return;
      }

      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      form.setValue(field, data.publicUrl, {
        shouldDirty: true,
        shouldValidate: true,
      });
      toast.success(field === "club_logo" ? "Logo uploaded" : "Banner uploaded");
    } finally {
      setUploading(null);
    }
  }

  const logo = form.watch("club_logo");
  const banner = form.watch("banner_url");

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="grid gap-8"
        noValidate
      >
        <section className="grid gap-5 rounded-xl border bg-background p-6">
          <h2 className="text-base font-semibold tracking-tight">Identity</h2>

          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Leo Club of Colombo Host"
                    disabled={pending}
                    value={field.value}
                    onChange={(e) => onNameChange(e.target.value)}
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
                    placeholder="colombo-host"
                    disabled={pending}
                    {...field}
                    onChange={(e) => {
                      setSlugTouched(true);
                      field.onChange(e);
                    }}
                  />
                </FormControl>
                <FormDescription>
                  Used in the public URL: <code>/clubs/{field.value || "your-slug"}</code>
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              control={form.control}
              name="chartered"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Chartered year</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      inputMode="numeric"
                      placeholder="1985"
                      disabled={pending}
                      value={field.value ?? ""}
                      onChange={(e) => {
                        const v = e.target.value;
                        field.onChange(v === "" ? undefined : Number(v));
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="zone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Zone</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Zone 1"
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
              name="region"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Region</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Region A"
                      disabled={pending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </section>

        <section className="grid gap-5 rounded-xl border bg-background p-6">
          <h2 className="text-base font-semibold tracking-tight">Branding</h2>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-8">
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium">Logo</p>
              <div className="flex size-24 items-center justify-center overflow-hidden rounded-md border bg-muted/30">
                {logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logo} alt="Logo" className="h-full w-full object-cover" />
                ) : (
                  <ImageIcon className="size-5 text-muted-foreground" />
                )}
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => logoInputRef.current?.click()}
                disabled={uploading !== null || pending}
              >
                {uploading === "logo" ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Uploading…
                  </>
                ) : (
                  <>
                    <Upload className="size-4" />
                    {logo ? "Replace" : "Upload"} logo
                  </>
                )}
              </Button>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void uploadImage(file, "club_logo");
                }}
              />
              <p className="text-xs text-muted-foreground">
                Bucket: <code>club-logos</code>
              </p>
            </div>

            <div className="flex-1">
              <p className="text-sm font-medium">Banner</p>
              <div className="mt-2 flex aspect-[3/1] w-full max-w-md items-center justify-center overflow-hidden rounded-md border bg-muted/30">
                {banner ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={banner}
                    alt="Banner"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImageIcon className="size-5 text-muted-foreground" />
                )}
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => bannerInputRef.current?.click()}
                disabled={uploading !== null || pending}
              >
                {uploading === "banner" ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Uploading…
                  </>
                ) : (
                  <>
                    <Upload className="size-4" />
                    {banner ? "Replace" : "Upload"} banner
                  </>
                )}
              </Button>
              <input
                ref={bannerInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void uploadImage(file, "banner_url");
                }}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Bucket: <code>club-banners</code>
              </p>
            </div>
          </div>
        </section>

        <section className="grid gap-5 rounded-xl border bg-background p-6">
          <h2 className="text-base font-semibold tracking-tight">Status</h2>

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
                    <p className="text-sm font-medium">Club is active</p>
                    <p className="text-xs text-muted-foreground">
                      Inactive clubs are hidden from public lists and from
                      event-registration pickers.
                    </p>
                  </div>
                </div>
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
              "Create club"
            ) : (
              "Save changes"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
