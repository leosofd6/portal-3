"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  createPublication,
  updatePublication,
} from "@/lib/actions/publications";
import {
  PUBLICATION_TYPES,
  PUBLICATION_TYPE_LABELS,
  publicationInputSchema,
  toSlug,
  type PublicationInput,
} from "@/lib/validators/publications";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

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

type Props = {
  mode: "create" | "edit";
  publicationId?: string;
  initial?: Partial<PublicationInput>;
};

const DEFAULTS: PublicationInput = {
  type: "magazine",
  title: "",
  slug: "",
  pdf_url: "",
  cover_image_url: "",
  description: "",
};

export function PublicationForm({ mode, publicationId, initial }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState<"pdf" | "cover" | null>(null);
  const [slugTouched, setSlugTouched] = useState(
    mode === "edit" && !!initial?.slug,
  );
  const pdfRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);

  const form = useForm<PublicationInput>({
    resolver: zodResolver(publicationInputSchema),
    defaultValues: { ...DEFAULTS, ...initial },
  });

  function onTitleChange(value: string) {
    form.setValue("title", value, { shouldDirty: true });
    if (!slugTouched) {
      form.setValue("slug", toSlug(value), { shouldDirty: true });
    }
  }

  function onSubmit(values: PublicationInput) {
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createPublication(values)
          : await updatePublication(publicationId as string, values);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(
        mode === "create" ? "Publication created" : "Publication saved",
      );
      router.push("/dashboard/district/publications");
    });
  }

  async function uploadFile(
    file: File,
    kind: "pdf" | "cover",
  ): Promise<void> {
    if (kind === "pdf") {
      if (file.type !== "application/pdf") {
        toast.error("PDF only for this slot");
        return;
      }
      if (file.size > 30 * 1024 * 1024) {
        toast.error("PDF must be 30 MB or smaller");
        return;
      }
    } else {
      if (!file.type.startsWith("image/")) {
        toast.error("Cover must be an image");
        return;
      }
      if (file.size > 6 * 1024 * 1024) {
        toast.error("Cover must be 6 MB or smaller");
        return;
      }
    }

    setUploading(kind);
    try {
      const supabase = createSupabaseBrowserClient();
      const ext = file.name.split(".").pop()?.toLowerCase() ?? (kind === "pdf" ? "pdf" : "jpg");
      const path = `${publicationId ?? "new"}/${kind}-${Date.now()}.${ext}`;
      const bucket = kind === "pdf" ? "publications" : "publication-covers";

      const { error } = await supabase.storage
        .from(bucket)
        .upload(path, file, {
          cacheControl: "3600",
          upsert: true,
          contentType: file.type,
        });
      if (error) {
        toast.error(`Upload failed: ${error.message}`);
        return;
      }
      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      const field = kind === "pdf" ? "pdf_url" : "cover_image_url";
      form.setValue(field, data.publicUrl, {
        shouldDirty: true,
        shouldValidate: true,
      });
      toast.success(kind === "pdf" ? "PDF uploaded" : "Cover uploaded");
    } finally {
      setUploading(null);
    }
  }

  const pdfUrl = form.watch("pdf_url");
  const coverUrl = form.watch("cover_image_url");

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-8" noValidate>
        <section className="grid gap-5 rounded-xl border bg-background p-6">
          <h2 className="text-base font-semibold tracking-tight">Basics</h2>

          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Roar — January 2026"
                    disabled={pending}
                    value={field.value}
                    onChange={(e) => onTitleChange(e.target.value)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type</FormLabel>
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
                      {PUBLICATION_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {PUBLICATION_TYPE_LABELS[t]}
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
              name="slug"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Slug</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="roar-january-2026"
                      disabled={pending}
                      {...field}
                      onChange={(e) => {
                        setSlugTouched(true);
                        field.onChange(e);
                      }}
                    />
                  </FormControl>
                  <FormDescription>
                    Public URL: <code>/publications/{field.value || "your-slug"}</code>
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description (optional)</FormLabel>
                <FormControl>
                  <Textarea
                    rows={4}
                    placeholder="A short summary for the public listing."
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
          <h2 className="text-base font-semibold tracking-tight">Files</h2>

          <FormField
            control={form.control}
            name="pdf_url"
            render={({ field }) => (
              <FormItem>
                <FormLabel>PDF</FormLabel>
                <div className="rounded-md border bg-muted/20 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <div className="grid size-10 place-items-center rounded-md border bg-background">
                        <FileText className="size-4" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">
                          {field.value ? "PDF uploaded" : "Upload the PDF"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Bucket <code>publications</code>. Up to 30 MB.
                        </p>
                        {field.value ? (
                          <a
                            href={field.value}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground underline underline-offset-4"
                          >
                            <ExternalLink className="size-3" />
                            Open in new tab
                          </a>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {field.value ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            form.setValue("pdf_url", "", {
                              shouldDirty: true,
                            })
                          }
                          disabled={pending || uploading !== null}
                        >
                          <X className="size-4" />
                          Clear
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => pdfRef.current?.click()}
                        disabled={pending || uploading !== null}
                      >
                        {uploading === "pdf" ? (
                          <>
                            <Loader2 className="size-4 animate-spin" />
                            Uploading…
                          </>
                        ) : (
                          <>
                            <Upload className="size-4" />
                            {field.value ? "Replace PDF" : "Upload PDF"}
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
                <input
                  ref={pdfRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void uploadFile(file, "pdf");
                  }}
                />
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="cover_image_url"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Cover image (optional)</FormLabel>
                <div className="rounded-md border bg-muted/20 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <div className="size-16 overflow-hidden rounded border bg-background">
                        {coverUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={coverUrl}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center">
                            <ImageIcon className="size-4 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium">
                          {coverUrl ? "Cover uploaded" : "Upload a cover"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Bucket <code>publication-covers</code>. Up to 6 MB.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {coverUrl ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            form.setValue("cover_image_url", "", {
                              shouldDirty: true,
                            })
                          }
                          disabled={pending || uploading !== null}
                        >
                          <X className="size-4" />
                          Clear
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => coverRef.current?.click()}
                        disabled={pending || uploading !== null}
                      >
                        {uploading === "cover" ? (
                          <>
                            <Loader2 className="size-4 animate-spin" />
                            Uploading…
                          </>
                        ) : (
                          <>
                            <Upload className="size-4" />
                            {coverUrl ? "Replace" : "Upload"} cover
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
                <input
                  ref={coverRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void uploadFile(file, "cover");
                  }}
                />
                <FormDescription>
                  Used as the card image on /publications and as the OpenGraph
                  image for social shares.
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
          <Button type="submit" disabled={pending || !pdfUrl}>
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving…
              </>
            ) : mode === "create" ? (
              "Create publication"
            ) : (
              "Save changes"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
