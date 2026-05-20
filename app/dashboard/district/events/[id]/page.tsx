import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireDistrictOfficer } from "@/lib/auth/session";
import {
  getActiveRegistrationForm,
  getEventById,
} from "@/lib/actions/events";
import { listAllRegistrations } from "@/lib/actions/event-registrations";

import { Button } from "@/components/ui/button";
import { EventTabs } from "./event-tabs";

export const metadata: Metadata = {
  title: "Event",
};

type Params = Promise<{ id: string }>;

export default async function DistrictEventDetailPage({
  params,
}: {
  params: Params;
}) {
  await requireDistrictOfficer();
  const { id } = await params;

  const [event, registrationForm, registrations] = await Promise.all([
    getEventById(id),
    getActiveRegistrationForm(id),
    listAllRegistrations({ eventId: id }),
  ]);

  if (!event) notFound();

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

      <header className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          District event
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {event.name}
        </h1>
      </header>

      <EventTabs
        event={event}
        registrationForm={registrationForm}
        registrations={registrations.map((r) => ({
          id: r.id,
          user_id: r.user_id,
          member_name: r.member_name,
          member_email: r.member_email,
          club_name: r.club_name,
          payment_status: r.payment_status,
          is_early_bird: r.is_early_bird,
          check_in_time: r.check_in_time,
          created_at: r.created_at,
        }))}
      />
    </div>
  );
}
