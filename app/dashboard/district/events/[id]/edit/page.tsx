import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import { toZonedTime } from "date-fns-tz";

import { requireDistrictOfficer } from "@/lib/auth/session";
import { getEventById } from "@/lib/actions/events";
import { DISTRICT_TIMEZONE } from "@/lib/format";
import type { EventInput } from "@/lib/validators/events";
import { Button } from "@/components/ui/button";
import { EventForm } from "../../event-form";

export const metadata: Metadata = {
  title: "Edit event",
};

type Params = Promise<{ id: string }>;

export default async function EditEventPage({ params }: { params: Params }) {
  await requireDistrictOfficer();
  const { id } = await params;
  const event = await getEventById(id);
  if (!event) notFound();

  // Convert stored UTC back to Asia/Colombo wall time for the datetime-local input.
  const zoned = toZonedTime(event.event_date, DISTRICT_TIMEZONE);
  const eventDateLocal = format(zoned, "yyyy-MM-dd'T'HH:mm");

  const initial: Partial<EventInput> = {
    name: event.name,
    description: event.description ?? "",
    event_date: eventDateLocal,
    event_time: event.event_time ?? "",
    location: event.location ?? "",
    organizer: event.organizer ?? "",
    contact_info: event.contact_info ?? "",
    banner_url: event.banner_url ?? "",
    status: event.status,
    web_publish: event.web_publish,
  };

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 mb-3 text-muted-foreground"
      >
        <Link href={`/dashboard/district/events/${id}`}>
          <ArrowLeft className="size-4" />
          Back to event
        </Link>
      </Button>

      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          District
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Edit event
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Editing &ldquo;{event.name}&rdquo;.
        </p>
      </header>

      <div className="mt-8">
        <EventForm mode="edit" eventId={id} initial={initial} />
      </div>
    </div>
  );
}
