import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireDistrictOfficer } from "@/lib/auth/session";
import {
  getCouncilById,
  getMemberById,
  listCategories,
  listPositionTypes,
} from "@/lib/actions/council";

import { Button } from "@/components/ui/button";
import { MemberForm } from "../../member-form";

export const metadata: Metadata = {
  title: "Edit council member",
};

type Params = Promise<{ id: string; memberId: string }>;

export default async function EditMemberPage({
  params,
}: {
  params: Params;
}) {
  await requireDistrictOfficer();
  const { id, memberId } = await params;

  const [council, member, categories, positionTypes] = await Promise.all([
    getCouncilById(id),
    getMemberById(memberId),
    listCategories(id),
    listPositionTypes(id),
  ]);
  if (!council || !member) notFound();
  if (member.council_id !== id) notFound();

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
          Edit {member.name}
        </h1>
      </header>

      <div className="mt-8">
        <MemberForm
          mode="edit"
          councilId={id}
          memberId={memberId}
          categories={categories.map((c) => ({ id: c.id, name: c.name }))}
          positionTypes={positionTypes.map((p) => ({
            id: p.id,
            type_name: p.type_name,
          }))}
          initial={{
            name: member.name,
            slug: member.slug,
            position_title: member.position_title ?? "",
            email: member.email ?? "",
            photo_url: member.photo_url ?? "",
            bio: member.bio ?? "",
            category_id: member.category_id ?? "",
            position_type_id: member.position_type_id ?? "",
            user_id: member.user_id ?? "",
            display_order: member.display_order,
            is_active: member.is_active,
          }}
        />
      </div>
    </div>
  );
}
