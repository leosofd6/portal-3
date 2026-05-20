import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireDistrictOfficer } from "@/lib/auth/session";
import { getPublicationById } from "@/lib/actions/publications";
import { Button } from "@/components/ui/button";
import { PublicationForm } from "../../publication-form";

export const metadata: Metadata = {
  title: "Edit publication",
};

type Params = Promise<{ id: string }>;

export default async function EditPublicationPage({
  params,
}: {
  params: Params;
}) {
  await requireDistrictOfficer();
  const { id } = await params;
  const publication = await getPublicationById(id);
  if (!publication) notFound();

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 mb-3 text-muted-foreground"
      >
        <Link href="/dashboard/district/publications">
          <ArrowLeft className="size-4" />
          All publications
        </Link>
      </Button>

      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          District
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Edit publication
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Editing &ldquo;{publication.title}&rdquo;.
        </p>
      </header>

      <div className="mt-8">
        <PublicationForm
          mode="edit"
          publicationId={id}
          initial={{
            type: publication.type,
            title: publication.title,
            slug: publication.slug,
            pdf_url: publication.pdf_url,
            cover_image_url: publication.cover_image_url ?? "",
            description: publication.description ?? "",
          }}
        />
      </div>
    </div>
  );
}
