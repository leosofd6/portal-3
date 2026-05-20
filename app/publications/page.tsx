import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";

import { listPublicationsCached } from "@/lib/actions/publications";
import {
  PUBLICATION_TYPES,
  type PublicationType,
} from "@/lib/validators/publications";

import { SiteShell } from "@/components/site/site-shell";
import { PublicationTypeBadge } from "@/components/publications/type-badge";
import { PublicationTypeFilter } from "@/app/dashboard/district/publications/type-filter";
import { formatColombo } from "@/lib/format";

export const metadata: Metadata = {
  title: "Publications",
  description:
    "Magazines, newsletters, brochures and reports from Leo District 306 D6.",
};

export const revalidate = 60;

type SearchParams = Promise<{ type?: string }>;

export default async function PublicPublicationsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const raw = await searchParams;
  const type =
    raw.type && (PUBLICATION_TYPES as readonly string[]).includes(raw.type)
      ? (raw.type as PublicationType)
      : "all";
  const rows = await listPublicationsCached(type);

  return (
    <SiteShell>
      <section className="border-b">
        <div className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            District library
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            Publications
          </h1>
          <p className="mt-4 max-w-2xl text-base text-muted-foreground">
            Read and download magazines, newsletters, brochures and annual
            reports from Leo District 306 D6.
          </p>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-6xl px-6 py-12 lg:py-16">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              {rows.length} publication{rows.length === 1 ? "" : "s"}
            </p>
            <PublicationTypeFilter />
          </div>

          {rows.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed bg-muted/30 px-6 py-12 text-center text-sm text-muted-foreground">
              No publications yet.
            </div>
          ) : (
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/publications/${p.slug}`}
                    className="group flex h-full flex-col overflow-hidden rounded-xl border bg-background transition-colors hover:border-foreground/15"
                  >
                    <div className="aspect-[3/4] w-full overflow-hidden border-b bg-muted/30">
                      {p.cover_image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.cover_image_url}
                          alt=""
                          className="h-full w-full object-cover transition-transform group-hover:scale-[1.02]"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-muted-foreground">
                          <FileText className="size-8" />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-5">
                      <PublicationTypeBadge type={p.type} />
                      <h3 className="font-semibold tracking-tight">
                        {p.title}
                      </h3>
                      {p.description ? (
                        <p className="line-clamp-2 text-sm text-muted-foreground">
                          {p.description}
                        </p>
                      ) : null}
                      <div className="mt-auto flex items-center justify-between pt-2 text-xs text-muted-foreground">
                        <span>{formatColombo(p.created_at, "d MMM yyyy")}</span>
                        <span className="inline-flex items-center gap-1 text-foreground">
                          Read
                          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </SiteShell>
  );
}
