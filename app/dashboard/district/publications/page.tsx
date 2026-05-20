import type { Metadata } from "next";
import Link from "next/link";
import { FileText, Plus } from "lucide-react";

import { requireDistrictOfficer } from "@/lib/auth/session";
import { listPublications } from "@/lib/actions/publications";
import {
  PUBLICATION_TYPES,
  type PublicationType,
} from "@/lib/validators/publications";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PublicationTypeBadge } from "@/components/publications/type-badge";
import { formatColombo } from "@/lib/format";

import { PublicationTypeFilter } from "./type-filter";
import { PublicationRowActions } from "./row-actions";

export const metadata: Metadata = {
  title: "Publications",
};

type SearchParams = Promise<{ type?: string }>;

export default async function PublicationsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requireDistrictOfficer();
  const raw = await searchParams;
  const type =
    raw.type && (PUBLICATION_TYPES as readonly string[]).includes(raw.type)
      ? (raw.type as PublicationType)
      : "all";

  const rows = await listPublications(type);

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            District
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Publications
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Magazines, newsletters, brochures and reports. Each one becomes a
            public page at <code>/publications/[slug]</code>.
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/district/publications/new">
            <Plus className="size-4" />
            New publication
          </Link>
        </Button>
      </header>

      <section className="mt-8 rounded-xl border bg-background">
        <div className="flex flex-col gap-3 border-b px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <p className="text-sm text-muted-foreground">
            {rows.length} publication{rows.length === 1 ? "" : "s"} on file.
          </p>
          <PublicationTypeFilter />
        </div>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
            <FileText className="size-7 text-muted-foreground" />
            <p className="text-sm font-medium">No publications match</p>
            <p className="max-w-md text-sm text-muted-foreground">
              {type === "all"
                ? "Upload the first one to populate the public site."
                : "Try clearing the type filter."}
            </p>
            {type === "all" ? (
              <Button asChild className="mt-3">
                <Link href="/dashboard/district/publications/new">
                  <Plus className="size-4" />
                  Add first publication
                </Link>
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[260px]">Title</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>Published</TableHead>
                  <TableHead className="w-[60px] text-right"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <Link
                        href={`/dashboard/district/publications/${row.id}/edit`}
                        className="flex items-center gap-3 hover:underline"
                      >
                        {row.cover_image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={row.cover_image_url}
                            alt=""
                            className="size-10 rounded border bg-muted object-cover"
                          />
                        ) : (
                          <div className="grid size-10 place-items-center rounded border bg-muted/40">
                            <FileText className="size-4 text-muted-foreground" />
                          </div>
                        )}
                        <span className="font-medium">{row.title}</span>
                      </Link>
                    </TableCell>
                    <TableCell>
                      <PublicationTypeBadge type={row.type} />
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      /{row.slug}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatColombo(row.created_at, "d MMM yyyy")}
                    </TableCell>
                    <TableCell className="text-right">
                      <PublicationRowActions
                        id={row.id}
                        slug={row.slug}
                        title={row.title}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </div>
  );
}
