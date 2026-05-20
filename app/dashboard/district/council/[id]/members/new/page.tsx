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

import { Button } from "@/components/ui/button";
import { MemberForm } from "../member-form";

export const metadata: Metadata = {
  title: "Add council member",
};

type Params = Promise<{ id: string }>;

export default async function NewMemberPage({
  params,
}: {
  params: Params;
}) {
  await requireDistrictOfficer();
  const { id } = await params;
  const council = await getCouncilById(id);
  if (!council) notFound();

  const [categories, positionTypes, existingMembers] = await Promise.all([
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
        <Link href={`/dashboard/district/council/${id}`}>
          <ArrowLeft className="size-4" />
          Back to {council.slug}
        </Link>
      </Button>

      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          District council · {council.slug}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Add council member
        </h1>
      </header>

      <div className="mt-8">
        <MemberForm
          mode="create"
          councilId={id}
          categories={categories.map((c) => ({ id: c.id, name: c.name }))}
          positionTypes={positionTypes.map((p) => ({
            id: p.id,
            type_name: p.type_name,
          }))}
          initial={{ display_order: existingMembers.length }}
        />
      </div>
    </div>
  );
}
