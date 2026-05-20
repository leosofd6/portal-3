import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireDistrictOfficer } from "@/lib/auth/session";
import { getClubById } from "@/lib/actions/clubs";
import { Button } from "@/components/ui/button";
import { ClubForm } from "../../club-form";

export const metadata: Metadata = {
  title: "Edit club",
};

type Params = Promise<{ id: string }>;

export default async function EditClubPage({ params }: { params: Params }) {
  await requireDistrictOfficer();
  const { id } = await params;
  const club = await getClubById(id);
  if (!club) notFound();

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 mb-3 text-muted-foreground"
      >
        <Link href={`/dashboard/district/clubs/${id}`}>
          <ArrowLeft className="size-4" />
          Back to club
        </Link>
      </Button>

      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          District
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Edit club
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Editing &ldquo;{club.name}&rdquo;.
        </p>
      </header>

      <div className="mt-8">
        <ClubForm
          mode="edit"
          clubId={id}
          initial={{
            name: club.name,
            slug: club.slug,
            club_logo: club.club_logo ?? "",
            banner_url: club.banner_url ?? "",
            chartered: club.chartered ?? undefined,
            zone: club.zone ?? "",
            region: club.region ?? "",
            is_active: club.is_active,
          }}
        />
      </div>
    </div>
  );
}
