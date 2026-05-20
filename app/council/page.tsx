import type { Metadata } from "next";
import Link from "next/link";
import { ScrollText } from "lucide-react";

import {
  getActiveCouncil,
  listCategories,
  listMembers,
  listPositionTypes,
  type MemberRow,
} from "@/lib/actions/council";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { SiteShell } from "@/components/site/site-shell";

export const metadata: Metadata = {
  title: "District Council",
  description: "Meet the officers and members of the active Leo District 306 D6 council.",
};

// Public pages: ISR with the same 60s cadence we use for announcements.
export const revalidate = 60;

export default async function PublicCouncilPage() {
  const council = await getActiveCouncil();

  if (!council) {
    return (
      <SiteShell>
        <div className="mx-auto max-w-3xl px-6 py-20 text-center">
          <ScrollText className="mx-auto size-9 text-muted-foreground" />
          <h1 className="mt-4 text-3xl font-semibold tracking-tight">
            District council
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            The current council hasn&apos;t been published yet. Check back soon.
          </p>
        </div>
      </SiteShell>
    );
  }

  const [allCategories, allMembers, allPositionTypes] = await Promise.all([
    listCategories(council.id),
    listMembers(council.id, { activeOnly: true }),
    listPositionTypes(council.id),
  ]);

  const categories = allCategories.filter((c) => c.is_active);
  const positionTypeName = new Map<string, string>();
  for (const p of allPositionTypes) positionTypeName.set(p.id, p.type_name);

  // Bucket members by category, plus a trailing "Other" group for anything
  // without a category.
  const buckets = new Map<string, MemberRow[]>();
  const uncategorized: MemberRow[] = [];
  for (const member of allMembers) {
    if (member.category_id) {
      const list = buckets.get(member.category_id) ?? [];
      list.push(member);
      buckets.set(member.category_id, list);
    } else {
      uncategorized.push(member);
    }
  }

  return (
    <SiteShell>
      <section className="border-b">
        <div className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Council year {council.slug}
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            The District 306 D6 council
          </h1>
          <p className="mt-4 max-w-2xl text-base text-muted-foreground">
            The team of officers steering the district this year. Click any
            member to learn more.
          </p>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-6xl px-6 py-12 lg:py-16">
          {allMembers.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-muted/30 px-6 py-12 text-center text-sm text-muted-foreground">
              No members published for this council yet.
            </div>
          ) : (
            <div className="grid gap-12">
              {categories.map((category) => {
                const members = buckets.get(category.id) ?? [];
                if (members.length === 0) return null;
                return (
                  <div key={category.id}>
                    <h2 className="text-xl font-semibold tracking-tight">
                      {category.name}
                    </h2>
                    <MemberGrid
                      members={members}
                      positionTypeName={positionTypeName}
                    />
                  </div>
                );
              })}

              {uncategorized.length > 0 ? (
                <div>
                  <h2 className="text-xl font-semibold tracking-tight">
                    Other members
                  </h2>
                  <MemberGrid
                    members={uncategorized}
                    positionTypeName={positionTypeName}
                  />
                </div>
              ) : null}
            </div>
          )}
        </div>
      </section>
    </SiteShell>
  );
}

function MemberGrid({
  members,
  positionTypeName,
}: {
  members: MemberRow[];
  positionTypeName: Map<string, string>;
}) {
  return (
    <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {members.map((member) => {
        const initials = member.name
          .split(/\s+/)
          .map((p) => p[0])
          .slice(0, 2)
          .join("")
          .toUpperCase();
        const positionType = member.position_type_id
          ? positionTypeName.get(member.position_type_id)
          : null;
        return (
          <li key={member.id}>
            <Link
              href={`/council/${member.slug}`}
              className="group flex items-center gap-4 rounded-xl border bg-background p-4 transition-colors hover:border-foreground/15"
            >
              <Avatar className="size-14">
                {member.photo_url ? (
                  <AvatarImage src={member.photo_url} alt="" />
                ) : null}
                <AvatarFallback className="text-base">{initials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium leading-tight group-hover:underline">
                  {member.name}
                </p>
                {member.position_title ? (
                  <p className="truncate text-xs text-muted-foreground">
                    {member.position_title}
                  </p>
                ) : null}
                {positionType ? (
                  <Badge
                    variant="outline"
                    className="mt-1.5 text-[11px]"
                  >
                    {positionType}
                  </Badge>
                ) : null}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
