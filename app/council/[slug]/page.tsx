import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail } from "lucide-react";

import {
  getActiveCouncil,
  getMemberBySlug,
  listCategories,
  listPositionTypes,
} from "@/lib/actions/council";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/components/markdown";
import { SiteShell } from "@/components/site/site-shell";

export const revalidate = 60;

type Params = Promise<{ slug: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  const council = await getActiveCouncil();
  if (!council) return { title: "Council member" };
  const member = await getMemberBySlug(council.id, slug);
  if (!member) return { title: "Council member" };
  return {
    title: `${member.name} — ${council.slug} council`,
    description: member.position_title ?? undefined,
    openGraph: member.photo_url
      ? { images: [{ url: member.photo_url }] }
      : undefined,
  };
}

export default async function PublicCouncilMemberPage({
  params,
}: {
  params: Params;
}) {
  const { slug } = await params;
  const council = await getActiveCouncil();
  if (!council) notFound();

  const member = await getMemberBySlug(council.id, slug);
  if (!member || !member.is_active) notFound();

  const [categories, positionTypes] = await Promise.all([
    listCategories(council.id),
    listPositionTypes(council.id),
  ]);

  const categoryName = member.category_id
    ? categories.find((c) => c.id === member.category_id)?.name
    : null;
  const positionType = member.position_type_id
    ? positionTypes.find((p) => p.id === member.position_type_id)?.type_name
    : null;

  const initials = member.name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <SiteShell>
      <section className="border-b">
        <div className="mx-auto max-w-4xl px-6 py-12">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="-ml-2 mb-6 text-muted-foreground"
          >
            <Link href="/council">
              <ArrowLeft className="size-4" />
              Back to council
            </Link>
          </Button>

          <div className="flex flex-col items-start gap-6 sm:flex-row">
            <Avatar className="size-28 ring-4 ring-background">
              {member.photo_url ? (
                <AvatarImage src={member.photo_url} alt="" />
              ) : null}
              <AvatarFallback className="text-xl">{initials}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {council.slug} council
              </p>
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                {member.name}
              </h1>
              {member.position_title ? (
                <p className="text-base text-muted-foreground">
                  {member.position_title}
                </p>
              ) : null}
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {positionType ? (
                  <Badge variant="outline">{positionType}</Badge>
                ) : null}
                {categoryName ? (
                  <Badge variant="outline">{categoryName}</Badge>
                ) : null}
              </div>
              {member.email ? (
                <p className="mt-2">
                  <a
                    href={`mailto:${member.email}`}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline underline-offset-4 hover:text-foreground/80"
                  >
                    <Mail className="size-4" />
                    {member.email}
                  </a>
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {member.bio ? (
        <section>
          <div className="mx-auto max-w-4xl px-6 py-10">
            <Markdown source={member.bio} />
          </div>
        </section>
      ) : null}
    </SiteShell>
  );
}
