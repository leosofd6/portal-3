import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, CreditCard } from "lucide-react";

import { requireUser } from "@/lib/auth/session";
import { getActiveClubInfo } from "@/lib/auth/active-club";
import { listAvailableEventsForClub, listRegistrationsForActiveClub } from "@/lib/actions/event-registrations";
import { Button } from "@/components/ui/button";

import {
  REGISTRATION_PAYMENT_STATUSES,
  type RegistrationPaymentStatus,
} from "@/lib/validators/registrations";
import { RegistrationsTable } from "./registrations-table";

export const metadata: Metadata = {
  title: "Registrations",
};

type SearchParams = Promise<{
  q?: string;
  status?: string;
  checked_in?: string;
  event_id?: string;
}>;

export default async function ClubRegistrationsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requireUser();
  const raw = await searchParams;

  const { clubId } = await getActiveClubInfo();
  if (!clubId) {
    return (
      <div className="w-full px-6 py-8 lg:px-10">
        <header>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Club
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Registrations
          </h1>
        </header>
        <div className="mt-8 flex flex-col items-center gap-2 rounded-xl border border-dashed bg-muted/30 px-6 py-16 text-center">
          <ClipboardList className="size-7 text-muted-foreground" />
          <p className="text-sm font-medium">
            You&apos;re not assigned to any club
          </p>
        </div>
      </div>
    );
  }

  const status =
    raw.status &&
    (REGISTRATION_PAYMENT_STATUSES as readonly string[]).includes(raw.status)
      ? (raw.status as RegistrationPaymentStatus)
      : "all";
  const checkedIn =
    raw.checked_in === "yes" || raw.checked_in === "no"
      ? raw.checked_in
      : "all";

  const [rows, openEvents] = await Promise.all([
    listRegistrationsForActiveClub({
      eventId: raw.event_id,
      paymentStatus: status,
      checkedIn,
      search: raw.q,
    }),
    listAvailableEventsForClub(),
  ]);

  const events = openEvents.map((e) => ({ id: e.id, name: e.name }));

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Club
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Registrations
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Everyone your club has registered for district events, with their
            payment status.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/club/payments">
            <CreditCard className="size-4" />
            Payments
          </Link>
        </Button>
      </header>

      <section className="mt-8 rounded-xl border bg-background">
        <RegistrationsTable
          rows={rows.map((r) => ({
            id: r.id,
            event_id: r.event_id,
            event_name: r.event_name,
            user_id: r.user_id,
            member_name: r.member_name,
            member_email: r.member_email,
            club_name: r.club_name,
            payment_status: r.payment_status,
            is_early_bird: r.is_early_bird,
            check_in_time: r.check_in_time,
            created_at: r.created_at,
          }))}
          events={events}
        />
      </section>
    </div>
  );
}
