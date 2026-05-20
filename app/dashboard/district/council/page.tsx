import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ScrollText } from "lucide-react";

import { requireDistrictOfficer } from "@/lib/auth/session";
import { listCouncils } from "@/lib/actions/council";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { CouncilFormDialog } from "./council-form-dialog";

export const metadata: Metadata = {
  title: "Council",
};

export default async function DistrictCouncilPage() {
  await requireDistrictOfficer();
  const councils = await listCouncils();

  const currentYear = new Date().getUTCFullYear();

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            District
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            District council
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Manage council years, their categories, position types and the
            people listed on the public council page.
          </p>
        </div>
        <CouncilFormDialog mode="create" />
      </header>

      <section className="mt-8 rounded-xl border bg-background">
        {councils.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
            <ScrollText className="size-7 text-muted-foreground" />
            <p className="text-sm font-medium">No councils yet</p>
            <p className="max-w-md text-sm text-muted-foreground">
              Start with the current year (e.g. <code>2024-25</code>) and add
              categories, position types and members underneath it.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Slug</TableHead>
                  <TableHead>Years</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[140px] text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {councils.map((c) => {
                  const isCurrent =
                    c.is_active &&
                    c.start_year <= currentYear &&
                    c.end_year >= currentYear;
                  return (
                    <TableRow key={c.id}>
                      <TableCell>
                        <Link
                          href={`/dashboard/district/council/${c.id}`}
                          className="font-medium hover:underline"
                        >
                          {c.slug}
                        </Link>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {c.start_year}
                        {c.end_year !== c.start_year ? `–${c.end_year}` : ""}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-2">
                          {c.is_active ? (
                            <Badge
                              variant="outline"
                              className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            >
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="outline">Inactive</Badge>
                          )}
                          {isCurrent ? (
                            <Badge
                              variant="outline"
                              className="border-foreground/30 bg-foreground/5"
                            >
                              Current year
                            </Badge>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild size="sm" variant="ghost">
                          <Link href={`/dashboard/district/council/${c.id}`}>
                            Manage
                            <ArrowRight className="size-4" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </div>
  );
}
