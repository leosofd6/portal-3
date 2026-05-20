import { z } from "zod";

export const ANNOUNCEMENT_STATUSES = [
  "draft",
  "published",
  "archived",
] as const;
export type AnnouncementStatus = (typeof ANNOUNCEMENT_STATUSES)[number];

export const announcementInputSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(180, "Title is too long"),
  content: z
    .string()
    .min(1, "Content is required")
    .max(20_000, "Content is too long"),
  status: z.enum(ANNOUNCEMENT_STATUSES),
});

export type AnnouncementInput = z.infer<typeof announcementInputSchema>;

export const ANNOUNCEMENT_STATUS_LABELS: Record<AnnouncementStatus, string> = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};
