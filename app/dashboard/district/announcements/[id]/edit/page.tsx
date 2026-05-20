import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireDistrictOfficer } from "@/lib/auth/session";
import { getAnnouncementById } from "@/lib/actions/announcements";
import { Button } from "@/components/ui/button";
import { AnnouncementForm } from "../../announcement-form";

export const metadata: Metadata = {
  title: "Edit announcement",
};

type Params = Promise<{ id: string }>;

export default async function EditAnnouncementPage({
  params,
}: {
  params: Params;
}) {
  await requireDistrictOfficer();
  const { id } = await params;
  const announcement = await getAnnouncementById(id);
  if (!announcement) notFound();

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
          Edit announcement
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Editing &ldquo;{announcement.title}&rdquo;.
        </p>
      </header>

      <div className="mt-8">
        <AnnouncementForm
          mode="edit"
          announcementId={id}
          initial={{
            title: announcement.title,
            content: announcement.content,
            status: announcement.status,
          }}
        />
      </div>
    </div>
  );
}
