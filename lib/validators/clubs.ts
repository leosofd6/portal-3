import { z } from "zod";

// kebab-case alphanumerics. Used in URLs (/clubs/:slug).
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CURRENT_YEAR = new Date().getFullYear();

export const clubInputSchema = z.object({
  name: z.string().min(1, "Name is required").max(180),
  slug: z
    .string()
    .min(1, "Slug is required")
    .max(80)
    .regex(SLUG_REGEX, "Use lowercase letters, numbers and dashes"),
  club_logo: z
    .string()
    .url("Enter a valid URL")
    .optional()
    .or(z.literal("")),
  banner_url: z
    .string()
    .url("Enter a valid URL")
    .optional()
    .or(z.literal("")),
  chartered: z
    .number()
    .int("Year must be a whole number")
    .min(1917, "Year looks too old")
    .max(CURRENT_YEAR + 1, "Year looks wrong")
    .optional(),
  zone: z.string().max(80).optional().or(z.literal("")),
  region: z.string().max(80).optional().or(z.literal("")),
  is_active: z.boolean(),
});

export type ClubInput = z.infer<typeof clubInputSchema>;

// Common Leo executive roles. We allow free text but suggest these.
export const LEO_EXEC_ROLES = [
  "club_president",
  "club_vice_president",
  "club_secretary",
  "club_treasurer",
  "club_membership_chair",
  "club_service_chair",
] as const;

export type LeoExecRole = (typeof LEO_EXEC_ROLES)[number];

export const assignExecutiveSchema = z.object({
  club_id: z.string().min(1, "Club id is required"),
  user_id: z.string().uuid("User id must be a UUID"),
  role: z.string().min(1, "Role label is required").max(120),
  leo_role: z.string().min(1, "Leo role is required").max(60),
});

export type AssignExecutiveInput = z.infer<typeof assignExecutiveSchema>;

// Editing a member from the club members page. Email + NIC are immutable
// per scope, so they don't appear here.
export const updateMemberSchema = z.object({
  user_id: z.string().uuid(),
  name: z.string().min(1, "Name is required").max(120),
  dob: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
    .optional()
    .or(z.literal("")),
  mylci_id: z.string().max(60).optional().or(z.literal("")),
  role: z.string().max(60).optional().or(z.literal("")),
});

export type UpdateMemberInput = z.infer<typeof updateMemberSchema>;

// One row from a member-import CSV. Keep validation rules in sync with
// `createMemberSchema` so per-row preview matches what the server will do.
const NIC_REGEX = /^(?:\d{9}[VvXx]|\d{12})$/;

export const memberCsvRowSchema = z.object({
  name: z.string().min(1, "Name is required").max(120),
  email: z
    .string()
    .min(1, "Email is required")
    .email("Enter a valid email")
    .transform((v) => v.trim().toLowerCase()),
  nic: z
    .string()
    .min(1, "NIC is required")
    .regex(NIC_REGEX, "Enter a valid NIC")
    .transform((v) => v.trim().toUpperCase()),
  dob: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
    .optional()
    .or(z.literal("")),
  mylci_id: z.string().max(60).optional().or(z.literal("")),
  role: z.string().max(60).optional().or(z.literal("")),
});

export type MemberCsvRow = z.infer<typeof memberCsvRowSchema>;

// Generate a slug from a name. Used in the club create form.
export function toSlug(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
