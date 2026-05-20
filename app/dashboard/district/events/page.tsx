import Link from "next/link";
import type { Metadata } from "next";
import { CalendarDays, Eye, EyeOff, Plus } from "lucide-react";

import { requireDistrictOfficer } from "@/lib/auth/session";
import {
  listEvents,
  type EventListFilters,
} from "@/lib/actions/events";
import {
  EVENT_STATUSES,
  type EventStatus,
} from "@/lib/validators/events";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { EventStatusBadge } from "@/components/events/event-status-badge";
import { formatColombo } from "@/lib/format";
import { EventsFilters } from "./events-filters";

export const metadata: Metadata = {
  title: "Events",
};

type SearchParams = Promise<{
  status?: string;
  web_publish?: string;
  q?: string;
  from?: string;
  to?: string;
}>;

export default async function DistrictEventsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requireDistrictOfficer();

  const raw = await searchParams;
  const filters: EventListFilters = {
    status:
      raw.status && EVENT_STATUSES.includes(raw.status as EventStatus)
        ? (raw.status as EventStatus)
        : "all",
    webPublish:
      raw.web_publish === "yes" || raw.web_publish === "no"
        ? raw.web_publish
        : "all",
    search: raw.q,
    from: raw.from,
    to: raw.to,
  };

  const events = await listEvents(filters);

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            District
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Events
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Create, publish and manage district events. Toggle web publish to
            control whether they appear on the public site.
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/district/events/new">
            <Plus className="size-4" />
            New event
          </Link>
        </Button>
      </header>

      <section className="mt-8 rounded-xl border bg-background">
        <div className="border-b px-5 py-4">
          <EventsFilters />
        </div>

        {events.length === 0 ? (
          <EmptyState hasFilters={!!(raw.status || raw.q || raw.web_publish)} />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[260px]">Event</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Public</TableHead>
                  <TableHead className="text-right">Registrations</TableHead>
                  <TableHead className="w-[120px] text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {events.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell>
                      <Link
                        href={`/dashboard/district/events/${event.id}`}
                        className="flex flex-col gap-0.5 hover:underline"
                      >
                        <span className="font-medium leading-tight">
                          {event.name}
                        </span>
                        {event.location ? (
                          <span className="text-xs text-muted-foreground">
                            {event.location}
                          </span>
                        ) : null}
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <CalendarDays className="size-3.5" />
                        {formatColombo(event.event_date)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <EventStatusBadge status={event.status} />
                    </TableCell>
                    <TableCell>
                      {event.web_publish ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                          <Eye className="size-3.5" />
                          On site
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                          <EyeOff className="size-3.5" />
                          Hidden
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium">
                      {event.registrations_count}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild size="sm" variant="ghost">
                        <Link
                          href={`/dashboard/district/events/${event.id}`}
                        >
                          Open
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </div>
  );
}

function EmptyState({ hasFilters }: { hasFilters: boolean }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
      <CalendarDays className="size-8 text-muted-foreground" />
      <p className="text-sm font-medium">
        {hasFilters ? "No events match those filters." : "No events yet."}
      </p>
      <p className="max-w-md text-sm text-muted-foreground">
        {hasFilters
          ? "Clear filters or try a different search."
          : "Create the first event to get started."}
      </p>
      {!hasFilters ? (
        <Button asChild className="mt-3">
          <Link href="/dashboard/district/events/new">
            <Plus className="size-4" />
            Create event
          </Link>
        </Button>
      ) : null}
    </div>
  );
}
