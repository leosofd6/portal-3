import { z } from "zod";

export const PUBLICATION_TYPES = [
  "magazine",
  "newsletter",
  "brochure",
  "report",
  "other",
] as const;
export type PublicationType = (typeof PUBLICATION_TYPES)[number];

export const PUBLICATION_TYPE_LABELS: Record<PublicationType, string> = {
  magazine: "Magazine",
  newsletter: "Newsletter",
  brochure: "Brochure",
  report: "Report",
  other: "Other",
};

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const publicationInputSchema = z.object({
  type: z.enum(PUBLICATION_TYPES),
  title: z.string().min(1, "Title is required").max(200),
  slug: z
    .string()
    .min(1, "Slug is required")
    .max(120)
    .regex(SLUG_REGEX, "Use lowercase letters, numbers and dashes"),
  pdf_url: z.string().url("Upload a PDF first"),
  cover_image_url: z
    .string()
    .url("Enter a valid URL")
    .optional()
    .or(z.literal("")),
  description: z.string().max(2_000).optional().or(z.literal("")),
});

export type PublicationInput = z.infer<typeof publicationInputSchema>;

export function toSlug(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}
