import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, Users2 } from "lucide-react";

import { listPublicClubs } from "@/lib/actions/clubs";
import { SiteShell } from "@/components/site/site-shell";

export const metadata: Metadata = {
  title: "Clubs",
  description: "Leo clubs across District 306 D6.",
};

export const revalidate = 60;

export default async function PublicClubsPage() {
  const clubs = await listPublicClubs();

  return (
    <SiteShell>
      <section className="border-b">
        <div className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            District 306 D6
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            Clubs
          </h1>
          <p className="mt-4 max-w-2xl text-base text-muted-foreground">
            Every Leo club in the district. Click a card to learn more about
            its executives and reach.
          </p>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-6xl px-6 py-12 lg:py-16">
          {clubs.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-muted/30 px-6 py-16 text-center">
              <Building2 className="mx-auto size-7 text-muted-foreground" />
              <p className="mt-2 text-sm font-medium">No clubs to show yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Once clubs are published they&apos;ll appear here.
              </p>
            </div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {clubs.map((club) => (
                <li key={club.id}>
                  <Link
                    href={`/clubs/${club.slug}`}
                    className="group flex h-full flex-col gap-4 rounded-xl border bg-background p-5 transition-colors hover:border-foreground/15"
                  >
                    <div className="flex items-start gap-3">
                      <div className="size-12 shrink-0 overflow-hidden rounded-md border bg-muted/40">
                        {club.club_logo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={club.club_logo}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-muted-foreground">
                            <Building2 className="size-5" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold tracking-tight">
                          {club.name}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {club.zone || club.region
                            ? `${club.zone ?? ""}${club.zone && club.region ? " · " : ""}${club.region ?? ""}`
                            : "Leo District 306 D6"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-auto flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Users2 className="size-3.5" />
                        {club.member_count} member
                        {club.member_count === 1 ? "" : "s"}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-foreground">
                        Visit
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
