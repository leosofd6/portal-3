import type { MetadataRoute } from "next";

import { listPublicEvents } from "@/lib/actions/events";
import { listPublicClubs } from "@/lib/actions/clubs";
import {
  getActiveCouncil,
  listMembers,
} from "@/lib/actions/council";
import { listPublicationsCached } from "@/lib/actions/publications";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
  "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  // Static public routes
  const base: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/events`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/clubs`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/council`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/publications`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
  ];

  // Dynamic routes — run in parallel so the sitemap stays fast.
  const [events, clubs, council, publications] = await Promise.all([
    listPublicEvents({ scope: "all" }),
    listPublicClubs(),
    getActiveCouncil(),
    listPublicationsCached("all"),
  ]);

  for (const event of events) {
    base.push({
      url: `${SITE_URL}/events/${event.id}`,
      lastModified: event.updated_at ? new Date(event.updated_at) : now,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  for (const club of clubs) {
    base.push({
      url: `${SITE_URL}/clubs/${club.slug}`,
      lastModified: club.updated_at ? new Date(club.updated_at) : now,
      changeFrequency: "weekly",
      priority: 0.6,
    });
  }

  if (council) {
    const members = await listMembers(council.id, { activeOnly: true });
    for (const member of members) {
      base.push({
        url: `${SITE_URL}/council/${member.slug}`,
        lastModified: new Date(member.updated_at),
        changeFrequency: "monthly",
        priority: 0.5,
      });
    }
  }

  for (const pub of publications) {
    base.push({
      url: `${SITE_URL}/publications/${pub.slug}`,
      lastModified: new Date(pub.updated_at),
      changeFrequency: "monthly",
      priority: 0.6,
    });
  }

  return base;
}
