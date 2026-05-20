import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { requireDistrictOfficer } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import { AnnouncementForm } from "../announcement-form";

export const metadata: Metadata = {
  title: "New announcement",
};

export default async function NewAnnouncementPage() {
  await requireDistrictOfficer();

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 mb-3 text-muted-foreground"
      >
        <Link href="/dashboard/district/announcements">
          <ArrowLeft className="size-4" />
          All announcements
        </Link>
      </Button>

      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          District
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          New announcement
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Save as a draft first if you&apos;d like to review later, then flip
          to published.
        </p>
      </header>

      <div className="mt-8">
        <AnnouncementForm mode="create" />
      </div>
    </div>
  );
}
