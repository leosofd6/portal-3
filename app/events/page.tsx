import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";

import { listPublicEvents } from "@/lib/actions/events";
import { SiteShell } from "@/components/site/site-shell";
import { formatColombo } from "@/lib/format";

import { PublicEventsFilters } from "./events-filters";

export const metadata: Metadata = {
  title: "Events",
  description: "Upcoming and past events from Leo District 306 D6.",
};

export const revalidate = 60;

type SearchParams = Promise<{ scope?: string; q?: string }>;

export default async function PublicEventsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const raw = await searchParams;
  const scope =
    raw.scope === "past" || raw.scope === "all" ? raw.scope : "upcoming";

  const events = await listPublicEvents({
    scope,
    search: raw.q,
  });

  return (
    <SiteShell>
      <section className="border-b">
        <div className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            District events
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            Events
          </h1>
          <p className="mt-4 max-w-2xl text-base text-muted-foreground">
            Conventions, training sessions and community days — everything
            the district is hosting this year.
          </p>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-6xl px-6 py-12 lg:py-16">
          <PublicEventsFilters />

          {events.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed bg-muted/30 px-6 py-16 text-center">
              <CalendarDays className="mx-auto size-7 text-muted-foreground" />
              <p className="mt-2 text-sm font-medium">No events to show</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {scope === "upcoming"
                  ? "Nothing on the calendar yet — check back soon."
                  : "Try a different filter or search."}
              </p>
            </div>
          ) : (
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((event) => (
                <li key={event.id}>
                  <Link
                    href={`/events/${event.id}`}
                    className="group flex h-full flex-col overflow-hidden rounded-xl border bg-background transition-colors hover:border-foreground/15"
                  >
                    <div className="aspect-[3/1] w-full overflow-hidden border-b bg-muted/30">
                      {event.banner_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={event.banner_url}
                          alt=""
                          className="h-full w-full object-cover transition-transform group-hover:scale-[1.02]"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-muted-foreground">
                          <CalendarDays className="size-7" />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-5">
                      <h3 className="font-semibold tracking-tight">
                        {event.name}
                      </h3>
                      <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="size-3.5" />
                          {formatColombo(event.event_date)}
                        </span>
                        {event.location ? (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="size-3.5" />
                            {event.location}
                          </span>
                        ) : null}
                      </div>
                      <span className="mt-auto inline-flex items-center gap-1 pt-2 text-xs font-medium text-foreground">
                        View details
                        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </SiteShell>
  );
}
