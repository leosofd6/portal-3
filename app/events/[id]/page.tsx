import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock,
  Mail,
  MapPin,
  TicketCheck,
  User2,
} from "lucide-react";

import { getPublicEventById } from "@/lib/actions/events";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SiteShell } from "@/components/site/site-shell";
import { formatColombo, formatLKR } from "@/lib/format";

export const revalidate = 60;

type Params = Promise<{ id: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { id } = await params;
  const event = await getPublicEventById(id);
  if (!event) return { title: "Event" };
  return {
    title: event.name,
    description: event.description?.slice(0, 200) ?? undefined,
    openGraph: event.banner_url
      ? {
          title: event.name,
          description: event.description?.slice(0, 200) ?? undefined,
          images: [{ url: event.banner_url }],
          type: "article",
        }
      : {
          title: event.name,
          description: event.description?.slice(0, 200) ?? undefined,
        },
  };
}

export default async function PublicEventDetail({
  params,
}: {
  params: Params;
}) {
  const { id } = await params;
  const event = await getPublicEventById(id);
  if (!event) notFound();

  const reg = event.registration;
  const now = Date.now();
  const opensAtOk = reg?.opens_at
    ? new Date(reg.opens_at).getTime() <= now
    : true;
  const closesAtOk = reg?.closes_at
    ? new Date(reg.closes_at).getTime() >= now
    : true;
  const registrationOpen = !!reg && opensAtOk && closesAtOk;

  const earlyBird =
    reg?.is_early_bird_open && reg?.early_bird_ticket_price
      ? Number(reg.early_bird_ticket_price)
      : null;
  const regularPrice = reg ? Number(reg.ticket_price) : null;

  return (
    <SiteShell>
      <section className="border-b">
        <div className="mx-auto max-w-5xl px-6 py-10">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="-ml-2 mb-6 text-muted-foreground"
          >
            <Link href="/events">
              <ArrowLeft className="size-4" />
              All events
            </Link>
          </Button>

          {event.banner_url ? (
            <div className="mb-6 overflow-hidden rounded-xl border bg-background">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={event.banner_url}
                alt=""
                className="aspect-[3/1] w-full object-cover"
              />
            </div>
          ) : null}

          <div className="flex flex-col gap-3">
            {event.status === "closed" ? (
              <Badge
                variant="outline"
                className="self-start border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300"
              >
                Registrations closed
              </Badge>
            ) : null}
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {event.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-4" />
                {formatColombo(event.event_date)}
              </span>
              {event.event_time ? (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="size-4" />
                  {event.event_time}
                </span>
              ) : null}
              {event.location ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-4" />
                  {event.location}
                </span>
              ) : null}
              {event.organizer ? (
                <span className="inline-flex items-center gap-1.5">
                  <User2 className="size-4" />
                  {event.organizer}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="border-b bg-muted/20">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-6 py-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            {regularPrice !== null ? (
              <>
                {earlyBird !== null ? (
                  <>
                    <Badge
                      variant="outline"
                      className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    >
                      <TicketCheck className="size-3.5" />
                      Early bird {formatLKR(earlyBird)}
                    </Badge>
                    <span className="text-xs text-muted-foreground line-through">
                      {formatLKR(regularPrice)}
                    </span>
                  </>
                ) : (
                  <Badge variant="outline">
                    <TicketCheck className="size-3.5" />
                    {formatLKR(regularPrice)}
                  </Badge>
                )}
                {reg?.closes_at ? (
                  <span className="text-xs text-muted-foreground">
                    Closes {formatColombo(reg.closes_at)}
                  </span>
                ) : null}
              </>
            ) : (
              <span className="text-sm text-muted-foreground">
                Registration not open
              </span>
            )}
          </div>

          {registrationOpen ? (
            <Button asChild>
              <Link
                href={`/login?next=${encodeURIComponent(`/dashboard/club/events/${event.id}/register`)}`}
              >
                Sign in to register members
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          ) : (
            <Button variant="outline" disabled>
              Registration closed
            </Button>
          )}
        </div>
      </section>

      {event.description ? (
        <section>
          <div className="mx-auto max-w-5xl px-6 py-12">
            <h2 className="text-lg font-semibold tracking-tight">
              About this event
            </h2>
            <div className="mt-3 whitespace-pre-wrap text-base leading-7 text-foreground/90">
              {event.description}
            </div>
          </div>
        </section>
      ) : null}

      {event.contact_info ? (
        <section className="border-t bg-muted/20">
          <div className="mx-auto max-w-5xl px-6 py-10">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              <Mail className="size-3.5" />
              Contact
            </h2>
            <p className="mt-2 whitespace-pre-wrap text-sm text-foreground/90">
              {event.contact_info}
            </p>
          </div>
        </section>
      ) : null}
    </SiteShell>
  );
}
