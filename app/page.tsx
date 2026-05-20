import Link from "next/link";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  FileText,
  MapPin,
  ShieldCheck,
  Users2,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/components/markdown";
import { PublicationTypeBadge } from "@/components/publications/type-badge";
import { SiteShell } from "@/components/site/site-shell";

import { listPublishedAnnouncements } from "@/lib/actions/announcements";
import {
  getActiveCouncil,
  getCouncilPresident,
  type MemberRow as CouncilMemberRow,
} from "@/lib/actions/council";
import { listUpcomingPublicEvents } from "@/lib/actions/events";
import {
  getLatestPublication,
  type PublicationRow,
} from "@/lib/actions/publications";
import { getPublicStats } from "@/lib/actions/public-stats";
import { formatColombo } from "@/lib/format";

// Refresh the cached homepage every 60s so a new published announcement, event,
// or publication shows up without a full deploy.
export const revalidate = 60;

export default async function Home() {
  const [
    announcements,
    council,
    president,
    upcoming,
    latestPub,
    stats,
  ] = await Promise.all([
    listPublishedAnnouncements(5),
    getActiveCouncil(),
    getCouncilPresident(),
    listUpcomingPublicEvents(3),
    getLatestPublication(),
    getPublicStats(),
  ]);

  return (
    <SiteShell>
      <section className="border-b">
        <div className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-20 lg:flex-row lg:items-center lg:justify-between lg:py-28">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground">
              <span className="size-1.5 rounded-full bg-foreground" />
              Lions Clubs International · Sri Lanka
              {council ? (
                <span className="text-muted-foreground/70">
                  · Council {council.slug}
                </span>
              ) : null}
            </span>
            <h1 className="mt-5 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Leo District{" "}
              <span className="text-muted-foreground">306 D6</span>
            </h1>
            <p className="mt-5 text-base leading-7 text-muted-foreground sm:text-lg">
              The official platform for clubs across the district to manage
              members, register for events, submit payments and stay in sync
              with the district council.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/login">
                  Sign in
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/events">Upcoming events</Link>
              </Button>
            </div>

            <p className="mt-6 text-xs text-muted-foreground">
              Access is provided by your club officer. No public sign-up.
            </p>
          </div>

          <dl className="grid w-full max-w-md grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border text-sm shadow-sm">
            <Stat label="Active clubs" value={fmt(stats.clubs)} />
            <Stat label="Members" value={fmt(stats.members)} />
            <Stat label="Events this year" value={fmt(stats.events_this_year)} />
            <Stat label="Verified payments" value={fmt(stats.verified_payments)} />
          </dl>
        </div>
      </section>

      {upcoming.length > 0 ? (
        <section className="border-b">
          <div className="mx-auto max-w-6xl px-6 py-16">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  What&apos;s next
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                  Upcoming events
                </h2>
              </div>
              <Button asChild variant="ghost" size="sm" className="-mr-2">
                <Link href="/events">
                  All events
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>

            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {upcoming.map((event) => (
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
          </div>
        </section>
      ) : null}

      {announcements.length > 0 ? (
        <section className="border-b bg-muted/20">
          <div className="mx-auto max-w-6xl px-6 py-16">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Bell className="size-3.5" />
                Latest from the district
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                Announcements
              </h2>
            </div>

            <ul className="mt-8 grid gap-3">
              {announcements.map((a) => (
                <li
                  key={a.id}
                  className="rounded-xl border bg-background p-6"
                >
                  <div className="flex flex-col gap-1">
                    <p className="text-xs text-muted-foreground">
                      {formatColombo(a.created_at, "d MMM yyyy")}
                    </p>
                    <h3 className="text-lg font-semibold tracking-tight">
                      {a.title}
                    </h3>
                  </div>
                  <div className="mt-3">
                    <Markdown source={a.content} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {president || latestPub ? (
        <section className="border-b">
          <div className="mx-auto grid max-w-6xl gap-6 px-6 py-16 lg:grid-cols-2">
            {president ? <PresidentCallout member={president} /> : null}
            {latestPub ? <LatestPublicationCard latest={latestPub} /> : null}
          </div>
        </section>
      ) : null}

      <section className="border-b">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              What the portal does
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              Built for district operations
            </h2>
          </div>

          <div className="mt-10 grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-3">
            <Feature
              icon={<CalendarDays className="size-5" />}
              title="Events & tickets"
              body="District officers publish events with custom registration forms, early-bird pricing and capacity controls."
            />
            <Feature
              icon={<Users2 className="size-5" />}
              title="Member registration"
              body="Club officers register members in bulk for events, with submission data captured per attendee."
            />
            <Feature
              icon={<ShieldCheck className="size-5" />}
              title="Verified payments"
              body="One payment proof can cover multiple registrations. Admins verify, status flows back to the club."
            />
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-6 py-14 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-lg font-semibold tracking-tight">
              Club officer? Sign in to manage your members.
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Use the credentials provided by your district officer.
            </p>
          </div>
          <Button asChild size="lg">
            <Link href="/login">
              Sign in
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}

function PresidentCallout({ member }: { member: CouncilMemberRow }) {
  const initials = member.name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <Link
      href={`/council/${member.slug}`}
      className="group flex h-full items-center gap-5 rounded-xl border bg-background p-6 transition-colors hover:border-foreground/15"
    >
      <Avatar className="size-20">
        {member.photo_url ? <AvatarImage src={member.photo_url} alt="" /> : null}
        <AvatarFallback className="text-xl">{initials}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Council
        </p>
        <h3 className="mt-1 text-lg font-semibold tracking-tight">
          {member.name}
        </h3>
        {member.position_title ? (
          <p className="text-sm text-muted-foreground">
            {member.position_title}
          </p>
        ) : null}
        <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-foreground">
          Meet the council
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}

function LatestPublicationCard({ latest }: { latest: PublicationRow }) {
  return (
    <Link
      href={`/publications/${latest.slug}`}
      className="group flex h-full items-center gap-5 rounded-xl border bg-background p-6 transition-colors hover:border-foreground/15"
    >
      <div className="aspect-[3/4] w-24 shrink-0 overflow-hidden rounded-md border bg-muted/30">
        {latest.cover_image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={latest.cover_image_url}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <FileText className="size-6" />
          </div>
        )}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Latest publication
        </p>
        <h3 className="mt-1 text-lg font-semibold tracking-tight">
          {latest.title}
        </h3>
        <div className="mt-1">
          <PublicationTypeBadge type={latest.type} />
        </div>
        <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-foreground">
          Read on the publications page
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-background p-5">
      <dt className="text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-2 text-2xl font-semibold tracking-tight">{value}</dd>
    </div>
  );
}

function Feature({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="bg-background p-6">
      <div className="grid size-9 place-items-center rounded-md border bg-muted/40 text-foreground">
        {icon}
      </div>
      <h3 className="mt-4 text-sm font-semibold tracking-tight">{title}</h3>
      <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{body}</p>
    </div>
  );
}

const NUMBER_FORMATTER = new Intl.NumberFormat("en-LK");
function fmt(n: number): string {
  if (n === 0) return "—";
  return NUMBER_FORMATTER.format(n);
}
