"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import {
  AlertTriangle,
  CalendarDays,
  Clock,
  Mail,
  MapPin,
  Pencil,
  User2,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Separator } from "@/components/ui/separator";

import { EventStatusBadge } from "@/components/events/event-status-badge";
import { formatColombo } from "@/lib/format";
import { cancelEvent, type EventRow } from "@/lib/actions/events";

export function OverviewTab({ event }: { event: EventRow }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function onCancel() {
    startTransition(async () => {
      const result = await cancelEvent(event.id);
      if (result.ok) {
        toast.success("Event cancelled");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  const isCancelled = event.status === "cancelled";

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-4 rounded-xl border bg-background p-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <EventStatusBadge status={event.status} />
            {event.web_publish ? (
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                On public site
              </span>
            ) : (
              <span className="rounded-full border bg-muted px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Hidden from public
              </span>
            )}
          </div>
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
            {event.name}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline">
            <Link href={`/dashboard/district/events/${event.id}/edit`}>
              <Pencil className="size-4" />
              Edit
            </Link>
          </Button>
          {!isCancelled ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" disabled={pending}>
                  <AlertTriangle className="size-4" />
                  Cancel event
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancel this event?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Status flips to <strong>cancelled</strong>, the event is
                    removed from the public site, and clubs can no longer
                    register. Existing registrations are preserved for the
                    record.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={pending}>
                    Keep event
                  </AlertDialogCancel>
                  <AlertDialogAction onClick={onCancel} disabled={pending}>
                    {pending ? "Cancelling…" : "Cancel event"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : null}
        </div>
      </div>

      {event.banner_url ? (
        <div className="overflow-hidden rounded-xl border bg-background">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={event.banner_url}
            alt={`Banner for ${event.name}`}
            className="aspect-[3/1] w-full object-cover"
          />
        </div>
      ) : null}

      <div className="grid gap-6 rounded-xl border bg-background p-6 sm:grid-cols-2">
        <Detail
          icon={<CalendarDays className="size-4" />}
          label="Date"
          value={formatColombo(event.event_date)}
        />
        {event.event_time ? (
          <Detail
            icon={<Clock className="size-4" />}
            label="Display time"
            value={event.event_time}
          />
        ) : null}
        {event.location ? (
          <Detail
            icon={<MapPin className="size-4" />}
            label="Location"
            value={event.location}
          />
        ) : null}
        {event.organizer ? (
          <Detail
            icon={<User2 className="size-4" />}
            label="Organizer"
            value={event.organizer}
          />
        ) : null}
        {event.contact_info ? (
          <Detail
            icon={<Mail className="size-4" />}
            label="Contact"
            value={event.contact_info}
            className="sm:col-span-2"
          />
        ) : null}
      </div>

      {event.description ? (
        <div className="rounded-xl border bg-background p-6">
          <h3 className="text-sm font-semibold tracking-tight">Description</h3>
          <Separator className="my-3" />
          <p className="whitespace-pre-wrap text-sm leading-7 text-foreground/90">
            {event.description}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function Detail({
  icon,
  label,
  value,
  className,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </p>
      <p className="mt-1 text-sm leading-6 text-foreground/90">{value}</p>
    </div>
  );
}
