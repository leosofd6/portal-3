import { z } from "zod";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CURRENT_YEAR = new Date().getUTCFullYear();

// ---------------- Councils ----------------

export const councilInputSchema = z
  .object({
    slug: z
      .string()
      .min(1, "Slug is required")
      .max(40, "Slug is too long")
      .regex(
        SLUG_REGEX,
        "Use lowercase letters, numbers and dashes (e.g. 2024-25)",
      ),
    start_year: z
      .number()
      .int()
      .min(1990, "Year looks too old")
      .max(CURRENT_YEAR + 5, "Year looks wrong"),
    end_year: z
      .number()
      .int()
      .min(1990, "Year looks too old")
      .max(CURRENT_YEAR + 6, "Year looks wrong"),
    is_active: z.boolean(),
  })
  .refine((v) => v.end_year >= v.start_year, {
    message: "End year must be ≥ start year",
    path: ["end_year"],
  })
  .refine((v) => v.end_year - v.start_year <= 2, {
    message: "Council range can't span more than 2 years",
    path: ["end_year"],
  });

export type CouncilInput = z.infer<typeof councilInputSchema>;

// ---------------- Categories ----------------

export const categoryInputSchema = z.object({
  name: z.string().min(1, "Name is required").max(120),
  slug: z
    .string()
    .min(1, "Slug is required")
    .max(60)
    .regex(SLUG_REGEX, "Use lowercase letters, numbers and dashes"),
  display_order: z.number().int().min(0).max(1000),
  is_active: z.boolean(),
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;

// ---------------- Position types ----------------

export const positionTypeInputSchema = z.object({
  type_name: z.string().min(1, "Name is required").max(120),
  sort: z.number().int().min(0).max(1000),
});

export type PositionTypeInput = z.infer<typeof positionTypeInputSchema>;

// ---------------- Members ----------------

export const memberInputSchema = z.object({
  name: z.string().min(1, "Name is required").max(180),
  slug: z
    .string()
    .min(1, "Slug is required")
    .max(80)
    .regex(SLUG_REGEX, "Use lowercase letters, numbers and dashes"),
  position_title: z.string().max(180).optional().or(z.literal("")),
  email: z
    .string()
    .email("Enter a valid email")
    .optional()
    .or(z.literal("")),
  photo_url: z
    .string()
    .url("Enter a valid URL")
    .optional()
    .or(z.literal("")),
  bio: z.string().max(20_000).optional().or(z.literal("")),
  category_id: z.string().uuid().optional().or(z.literal("")),
  position_type_id: z.string().uuid().optional().or(z.literal("")),
  user_id: z.string().uuid().optional().or(z.literal("")),
  display_order: z.number().int().min(0).max(1000),
  is_active: z.boolean(),
});

export type MemberInput = z.infer<typeof memberInputSchema>;

// ---------------- Helpers ----------------

export function toSlug(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
