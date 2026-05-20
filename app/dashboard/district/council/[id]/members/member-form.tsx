"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Image as ImageIcon, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";

import { createMember, updateMember } from "@/lib/actions/council";
import {
  memberInputSchema,
  toSlug,
  type MemberInput,
} from "@/lib/validators/council";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const NONE_VALUE = "__none__";

type Props = {
  mode: "create" | "edit";
  councilId: string;
  memberId?: string;
  initial?: Partial<MemberInput>;
  categories: Array<{ id: string; name: string }>;
  positionTypes: Array<{ id: string; type_name: string }>;
};

const DEFAULTS: MemberInput = {
  name: "",
  slug: "",
  position_title: "",
  email: "",
  photo_url: "",
  bio: "",
  category_id: "",
  position_type_id: "",
  user_id: "",
  display_order: 0,
  is_active: true,
};

export function MemberForm({
  mode,
  councilId,
  memberId,
  initial,
  categories,
  positionTypes,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [slugTouched, setSlugTouched] = useState(
    mode === "edit" && !!initial?.slug,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<MemberInput>({
    resolver: zodResolver(memberInputSchema),
    defaultValues: { ...DEFAULTS, ...initial },
  });

  function onNameChange(value: string) {
    form.setValue("name", value, { shouldDirty: true });
    if (!slugTouched) {
      form.setValue("slug", toSlug(value), { shouldDirty: true });
    }
  }

  function onSubmit(values: MemberInput) {
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createMember(councilId, values)
          : await updateMember(memberId as string, councilId, values);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(mode === "create" ? "Member added" : "Member saved");
      router.push(`/dashboard/district/council/${councilId}`);
    });
  }

  async function onPickPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Pick an image file");
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      toast.error("Photo must be 6 MB or smaller");
      return;
    }

    setUploading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
      const path = `${councilId}/${memberId ?? "new"}-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("council-photos")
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
        .from("council-photos")
        .getPublicUrl(path);
      form.setValue("photo_url", data.publicUrl, {
        shouldDirty: true,
        shouldValidate: true,
      });
      toast.success("Photo uploaded");
    } finally {
      setUploading(false);
    }
  }

  const photo = form.watch("photo_url");
  const initials = (form.watch("name") || "?")
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-8" noValidate>
        <section className="grid gap-5 rounded-xl border bg-background p-6">
          <h2 className="text-base font-semibold tracking-tight">
            Identity
          </h2>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
            <div className="flex flex-col items-center gap-2">
              <Avatar className="size-24">
                {photo ? <AvatarImage src={photo} alt="" /> : null}
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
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
                    {photo ? "Replace" : "Upload"} photo
                  </>
                )}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onPickPhoto}
              />
              <p className="max-w-[10rem] text-center text-xs text-muted-foreground">
                Bucket <code>council-photos</code>
              </p>
            </div>

            <div className="grid flex-1 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Asanka Perera"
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
                        placeholder="asanka-perera"
                        disabled={pending}
                        {...field}
                        onChange={(e) => {
                          setSlugTouched(true);
                          field.onChange(e);
                        }}
                      />
                    </FormControl>
                    <FormDescription>
                      Public URL: <code>/council/{field.value || "your-slug"}</code>
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>
        </section>

        <section className="grid gap-5 rounded-xl border bg-background p-6">
          <h2 className="text-base font-semibold tracking-tight">Role</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="position_title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Position title</FormLabel>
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
              name="position_type_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Position type</FormLabel>
                  <Select
                    value={field.value === "" || field.value === undefined ? NONE_VALUE : field.value}
                    onValueChange={(v) =>
                      field.onChange(v === NONE_VALUE ? "" : v)
                    }
                    disabled={pending}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="None" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={NONE_VALUE}>None</SelectItem>
                      {positionTypes.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.type_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="category_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <Select
                    value={field.value === "" || field.value === undefined ? NONE_VALUE : field.value}
                    onValueChange={(v) =>
                      field.onChange(v === NONE_VALUE ? "" : v)
                    }
                    disabled={pending}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="None" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={NONE_VALUE}>None</SelectItem>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Used to group members on the public page.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="member@example.com"
                      disabled={pending}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Public — shown on the member&apos;s detail page.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="bio"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Bio</FormLabel>
                <FormControl>
                  <Textarea
                    rows={6}
                    placeholder="A short paragraph that appears on the public member page."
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
            name="user_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Linked user (optional)</FormLabel>
                <FormControl>
                  <Input
                    placeholder="auth user UUID"
                    disabled={pending}
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  Linking grants this member district-officer privileges via{" "}
                  <code>isDistrictOfficer</code>.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </section>

        <section className="grid gap-5 rounded-xl border bg-background p-6">
          <h2 className="text-base font-semibold tracking-tight">
            Display
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="display_order"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Display order</FormLabel>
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
                  <FormDescription>
                    Lower numbers appear first. Reorder via the list page too.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="is_active"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Visibility</FormLabel>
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
                        Show on the public council page
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Uncheck to keep on file but hide.
                      </p>
                    </div>
                  </div>
                </FormItem>
              )}
            />
          </div>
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
              "Add member"
            ) : (
              "Save changes"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
