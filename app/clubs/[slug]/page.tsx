import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, CalendarClock, Users2 } from "lucide-react";

import { getPublicClubBySlug } from "@/lib/actions/clubs";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SiteShell } from "@/components/site/site-shell";

export const revalidate = 60;

type Params = Promise<{ slug: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getPublicClubBySlug(slug);
  if (!detail) return { title: "Club" };
  return {
    title: detail.club.name,
    description: `Leo ${detail.club.name} · Leo District 306 D6`,
    openGraph: detail.club.banner_url
      ? {
          title: detail.club.name,
          images: [{ url: detail.club.banner_url }],
        }
      : undefined,
  };
}

export default async function PublicClubDetail({
  params,
}: {
  params: Params;
}) {
  const { slug } = await params;
  const detail = await getPublicClubBySlug(slug);
  if (!detail) notFound();

  const { club, executives, member_count, registrations_count } = detail;

  return (
    <SiteShell>
      {club.banner_url ? (
        <section className="border-b">
          <div className="mx-auto max-w-5xl px-6 pt-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={club.banner_url}
              alt=""
              className="aspect-[3/1] w-full rounded-xl border object-cover"
            />
          </div>
        </section>
      ) : null}

      <section className="border-b">
        <div className="mx-auto max-w-5xl px-6 py-10">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="-ml-2 mb-6 text-muted-foreground"
          >
            <Link href="/clubs">
              <ArrowLeft className="size-4" />
              All clubs
            </Link>
          </Button>

          <div className="flex flex-col items-start gap-6 sm:flex-row">
            <div className="size-20 shrink-0 overflow-hidden rounded-xl border bg-muted/40">
              {club.club_logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={club.club_logo}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-muted-foreground">
                  <Building2 className="size-6" />
                </div>
              )}
            </div>

            <div className="flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Leo District 306 D6
              </p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
                {club.name}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {club.chartered ? (
                  <span>Chartered {club.chartered}</span>
                ) : null}
                {club.zone ? <span>· Zone {club.zone}</span> : null}
                {club.region ? <span>· Region {club.region}</span> : null}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-lg border bg-background px-4 py-3">
                  <Users2 className="size-4 text-muted-foreground" />
                  <div className="leading-tight">
                    <p className="text-lg font-semibold">{member_count}</p>
                    <p className="text-xs text-muted-foreground">
                      Member{member_count === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-lg border bg-background px-4 py-3">
                  <CalendarClock className="size-4 text-muted-foreground" />
                  <div className="leading-tight">
                    <p className="text-lg font-semibold">
                      {registrations_count}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Event registration
                      {registrations_count === 1 ? "" : "s"} to date
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-5xl px-6 py-10">
          <h2 className="text-lg font-semibold tracking-tight">Executives</h2>
          {executives.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed bg-muted/30 px-6 py-10 text-center text-sm text-muted-foreground">
              No executives assigned yet.
            </div>
          ) : (
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {executives.map((exec) => {
                const name = exec.user?.name ?? "Executive";
                const initials = name
                  .split(/\s+/)
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase();
                return (
                  <li
                    key={exec.id}
                    className="flex items-center gap-3 rounded-xl border bg-background p-4"
                  >
                    <Avatar className="size-10">
                      {exec.user?.avatar_url ? (
                        <AvatarImage src={exec.user.avatar_url} alt="" />
                      ) : null}
                      <AvatarFallback className="text-xs">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{name}</p>
                      <Badge variant="outline" className="mt-1 text-[11px]">
                        {exec.role ?? exec.leo_role ?? "Executive"}
                      </Badge>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </SiteShell>
  );
}
