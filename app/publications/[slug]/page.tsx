import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, FileText } from "lucide-react";

import { getPublicationBySlug } from "@/lib/actions/publications";

import { Button } from "@/components/ui/button";
import { SiteShell } from "@/components/site/site-shell";
import { PublicationTypeBadge } from "@/components/publications/type-badge";
import { formatColombo } from "@/lib/format";

export const revalidate = 60;

type Params = Promise<{ slug: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  const publication = await getPublicationBySlug(slug);
  if (!publication) return { title: "Publication" };
  return {
    title: publication.title,
    description: publication.description ?? undefined,
    openGraph: publication.cover_image_url
      ? {
          title: publication.title,
          description: publication.description ?? undefined,
          images: [{ url: publication.cover_image_url }],
          type: "article",
        }
      : {
          title: publication.title,
          description: publication.description ?? undefined,
          type: "article",
        },
  };
}

export default async function PublicPublicationDetail({
  params,
}: {
  params: Params;
}) {
  const { slug } = await params;
  const publication = await getPublicationBySlug(slug);
  if (!publication) notFound();

  return (
    <SiteShell>
      <section className="border-b">
        <div className="mx-auto max-w-5xl px-6 py-10">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="-ml-2 mb-6 text-muted-foreground"
          >
            <Link href="/publications">
              <ArrowLeft className="size-4" />
              All publications
            </Link>
          </Button>

          <div className="flex flex-col items-start gap-8 sm:flex-row">
            <div className="w-full max-w-[12rem] shrink-0 overflow-hidden rounded-xl border bg-muted/30">
              <div className="aspect-[3/4] w-full">
                {publication.cover_image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={publication.cover_image_url}
                    alt={`Cover of ${publication.title}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground">
                    <FileText className="size-8" />
                  </div>
                )}
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <PublicationTypeBadge type={publication.type} />
              <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                {publication.title}
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Published {formatColombo(publication.created_at, "d MMM yyyy")}
              </p>
              {publication.description ? (
                <p className="mt-4 max-w-2xl text-base text-muted-foreground">
                  {publication.description}
                </p>
              ) : null}

              <div className="mt-6 flex flex-wrap gap-2">
                <Button asChild>
                  <a
                    href={publication.pdf_url}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Download className="size-4" />
                    Download PDF
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-5xl px-6 py-10">
          <h2 className="mb-3 text-sm font-semibold tracking-tight">
            Read in browser
          </h2>
          <div className="overflow-hidden rounded-xl border bg-muted/30">
            <object
              data={publication.pdf_url}
              type="application/pdf"
              className="h-[80vh] w-full"
              aria-label={`PDF reader for ${publication.title}`}
            >
              <div className="flex flex-col items-center gap-2 px-6 py-16 text-center text-sm">
                <FileText className="size-7 text-muted-foreground" />
                <p className="font-medium">
                  Your browser can&apos;t preview this PDF inline.
                </p>
                <Button asChild className="mt-2">
                  <a
                    href={publication.pdf_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Download className="size-4" />
                    Open the PDF
                  </a>
                </Button>
              </div>
            </object>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
