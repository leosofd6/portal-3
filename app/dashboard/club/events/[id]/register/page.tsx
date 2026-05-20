import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireUser } from "@/lib/auth/session";
import { getActiveClubInfo } from "@/lib/auth/active-club";
import { getEventForRegistration } from "@/lib/actions/event-registrations";
import { listClubMembers } from "@/lib/actions/club-members";

import { Button } from "@/components/ui/button";
import { RegistrationWizard } from "./wizard";

export const metadata: Metadata = {
  title: "Register members",
};

type Params = Promise<{ id: string }>;

export default async function RegisterMembersPage({
  params,
}: {
  params: Params;
}) {
  await requireUser();
  const { id } = await params;
  const { clubId } = await getActiveClubInfo();
  if (!clubId) notFound();

  const data = await getEventForRegistration(id);
  if (!data) notFound();

  const members = await listClubMembers(clubId);

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 mb-3 text-muted-foreground"
      >
        <Link href="/dashboard/club/events">
          <ArrowLeft className="size-4" />
          All open events
        </Link>
      </Button>

      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Club
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Register members
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Pick which of your members to register, fill out the event form, then
          confirm. Payment proof comes next.
        </p>
      </header>

      <div className="mt-8">
        <RegistrationWizard
          event={{
            id: data.event.id,
            name: data.event.name,
            event_date: data.event.event_date,
            event_time: data.event.event_time,
            location: data.event.location,
          }}
          form={data.form}
          members={members.map((m) => ({
            id: m.id,
            name: m.name,
            email: m.email,
            avatar_url: m.avatar_url,
          }))}
          alreadyRegisteredIds={data.alreadyRegisteredIds}
          totalRegistrationsForClub={data.totalRegistrationsForClub}
        />
      </div>
    </div>
  );
}
