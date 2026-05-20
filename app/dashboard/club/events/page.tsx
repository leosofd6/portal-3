import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  MapPin,
  TicketCheck,
  Users,
} from "lucide-react";

import { requireUser } from "@/lib/auth/session";
import { getActiveClubInfo } from "@/lib/auth/active-club";
import { listAvailableEventsForClub } from "@/lib/actions/event-registrations";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatColombo, formatLKR } from "@/lib/format";

export const metadata: Metadata = {
  title: "Events",
};

export default async function ClubEventsPage() {
  await requireUser();
  const { clubId } = await getActiveClubInfo();

  if (!clubId) {
    return (
      <div className="w-full px-6 py-8 lg:px-10">
        <header>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Club
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Events
          </h1>
        </header>
        <div className="mt-8 flex flex-col items-center gap-2 rounded-xl border border-dashed bg-muted/30 px-6 py-16 text-center">
          <CalendarDays className="size-7 text-muted-foreground" />
          <p className="text-sm font-medium">
            You&apos;re not assigned to any club
          </p>
          <p className="max-w-md text-sm text-muted-foreground">
            Ask a district officer to assign you as a club executive first.
          </p>
        </div>
      </div>
    );
  }

  const events = await listAvailableEventsForClub();

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Club
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Events open for registration
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          District events with an active registration form. Pick one to register
          members from your club.
        </p>
      </header>

      {events.length === 0 ? (
        <div className="mt-8 flex flex-col items-center gap-2 rounded-xl border border-dashed bg-muted/30 px-6 py-16 text-center">
          <CalendarDays className="size-7 text-muted-foreground" />
          <p className="text-sm font-medium">No upcoming events to register for</p>
          <p className="max-w-md text-sm text-muted-foreground">
            The district hasn&apos;t published any events with an active
            registration form yet. Check back soon.
          </p>
        </div>
      ) : (
        <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {events.map((event) => {
            const capacity =
              typeof event.form.settings.capacity === "number"
                ? (event.form.settings.capacity as number)
                : undefined;
            const closesAt =
              typeof event.form.settings.closes_at === "string"
                ? (event.form.settings.closes_at as string)
                : undefined;
            const seatsLeft =
              capacity !== undefined
                ? Math.max(capacity - event.capacity_taken, 0)
                : undefined;
            const closed = closesAt
              ? new Date(closesAt).getTime() < Date.now()
              : false;

            return (
              <article
                key={event.id}
                className="flex flex-col overflow-hidden rounded-xl border bg-background"
              >
                <div className="aspect-[3/1] w-full overflow-hidden border-b bg-muted/30">
                  {event.banner_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={event.banner_url}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-muted-foreground">
                      <CalendarDays className="size-6" />
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div>
                    <h3 className="font-semibold tracking-tight">
                      {event.name}
                    </h3>
                    <div className="mt-1.5 flex flex-col gap-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="size-3.5" />
                        {formatColombo(event.event_date)}
                        {event.event_time ? ` · ${event.event_time}` : ""}
                      </span>
                      {event.location ? (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="size-3.5" />
                          {event.location}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {event.form.is_early_bird_open &&
                    event.form.early_bird_ticket_price ? (
                      <>
                        <Badge
                          variant="outline"
                          className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        >
                          <TicketCheck className="size-3.5" />
                          Early bird {formatLKR(event.form.early_bird_ticket_price)}
                        </Badge>
                        <span className="text-xs text-muted-foreground line-through">
                          {formatLKR(event.form.ticket_price)}
                        </span>
                      </>
                    ) : (
                      <Badge variant="outline">
                        <TicketCheck className="size-3.5" />
                        {formatLKR(event.form.ticket_price)}
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3.5" />
                      {event.capacity_taken} registered
                      {seatsLeft !== undefined
                        ? ` · ${seatsLeft} left`
                        : ""}
                    </span>
                    {closesAt ? (
                      <span>
                        {closed ? "Closed" : `Closes ${formatColombo(closesAt)}`}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-auto pt-2">
                    <Button asChild className="w-full" disabled={closed}>
                      <Link
                        href={`/dashboard/club/events/${event.id}/register`}
                      >
                        Register members
                        <ArrowRight className="size-4" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
