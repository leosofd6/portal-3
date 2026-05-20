import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { requireDistrictOfficer } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import { EventForm } from "../event-form";

export const metadata: Metadata = {
  title: "New event",
};

export default async function NewEventPage() {
  await requireDistrictOfficer();

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 mb-3 text-muted-foreground"
      >
        <Link href="/dashboard/district/events">
          <ArrowLeft className="size-4" />
          All events
        </Link>
      </Button>

      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          District
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          New event
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Save as a draft first, then toggle status &amp; web publish to make it
          visible.
        </p>
      </header>

      <div className="mt-8">
        <EventForm mode="create" />
      </div>
    </div>
  );
}
