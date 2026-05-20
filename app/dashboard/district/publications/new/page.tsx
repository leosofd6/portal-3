import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { requireDistrictOfficer } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import { PublicationForm } from "../publication-form";

export const metadata: Metadata = {
  title: "New publication",
};

export default async function NewPublicationPage() {
  await requireDistrictOfficer();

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
          New publication
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Upload a PDF and a cover image. Once saved it shows up at
          /publications.
        </p>
      </header>

      <div className="mt-8">
        <PublicationForm mode="create" />
      </div>
    </div>
  );
}
