import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireDistrictOfficer } from "@/lib/auth/session";
import {
  getCouncilById,
  listCategories,
  listMembers,
  listPositionTypes,
} from "@/lib/actions/council";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { CouncilFormDialog } from "../council-form-dialog";
import { CouncilTabs } from "./council-tabs";

export const metadata: Metadata = {
  title: "Council",
};

type Params = Promise<{ id: string }>;

export default async function CouncilDetailPage({
  params,
}: {
  params: Params;
}) {
  await requireDistrictOfficer();
  const { id } = await params;
  const council = await getCouncilById(id);
  if (!council) notFound();

  const [categories, positionTypes, members] = await Promise.all([
    listCategories(id),
    listPositionTypes(id),
    listMembers(id),
  ]);

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 mb-3 text-muted-foreground"
      >
        <Link href="/dashboard/district/council">
          <ArrowLeft className="size-4" />
          All councils
        </Link>
      </Button>

      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            District council
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {council.slug}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>
              {council.start_year}
              {council.end_year !== council.start_year
                ? `–${council.end_year}`
                : ""}
            </span>
            {council.is_active ? (
              <Badge
                variant="outline"
                className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              >
                Active
              </Badge>
            ) : (
              <Badge variant="outline">Inactive</Badge>
            )}
          </div>
        </div>
        <CouncilFormDialog
          mode="edit"
          council={{
            id: council.id,
            slug: council.slug,
            start_year: council.start_year,
            end_year: council.end_year,
            is_active: council.is_active,
          }}
        />
      </header>

      <CouncilTabs
        councilId={id}
        categories={categories}
        positionTypes={positionTypes}
        members={members}
      />
    </div>
  );
}
