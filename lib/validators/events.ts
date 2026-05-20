import { z } from "zod";

export const EVENT_STATUSES = [
  "draft",
  "published",
  "closed",
  "cancelled",
] as const;

export type EventStatus = (typeof EVENT_STATUSES)[number];

export const eventInputSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  description: z.string().max(20_000).optional().or(z.literal("")),
  // HTML datetime-local field — `YYYY-MM-DDTHH:mm` (no timezone).
  // Server treats this as Asia/Colombo wall time and stores as UTC.
  event_date: z
    .string()
    .min(1, "Event date is required")
    .regex(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/,
      "Use the date+time picker",
    ),
  // Optional alternative display time (e.g. "6:30 PM doors").
  event_time: z.string().max(100).optional().or(z.literal("")),
  location: z.string().max(300).optional().or(z.literal("")),
  organizer: z.string().max(200).optional().or(z.literal("")),
  contact_info: z.string().max(500).optional().or(z.literal("")),
  banner_url: z
    .string()
    .url("Enter a valid URL")
    .optional()
    .or(z.literal("")),
  status: z.enum(EVENT_STATUSES),
  web_publish: z.boolean(),
});

export type EventInput = z.infer<typeof eventInputSchema>;

// ---------- Registration form (event_registration_forms) ----------

export const FIELD_TYPES = [
  "text",
  "email",
  "phone",
  "number",
  "select",
  "checkbox",
  "textarea",
] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

const fieldKeyRegex = /^[a-z][a-z0-9_]*$/;

const baseField = z.object({
  key: z
    .string()
    .min(1, "Field key is required")
    .max(60)
    .regex(fieldKeyRegex, "Use lower-case letters, numbers and underscores"),
  label: z.string().min(1, "Label is required").max(120),
  required: z.boolean(),
});

export const registrationFieldSchema = z.discriminatedUnion("type", [
  baseField.extend({
    type: z.enum(["text", "email", "phone", "number", "textarea", "checkbox"]),
  }),
  baseField.extend({
    type: z.literal("select"),
    options: z
      .array(z.string().min(1).max(120))
      .min(1, "Provide at least one option")
      .max(50),
  }),
]);

export type RegistrationFormField = z.infer<typeof registrationFieldSchema>;

export const registrationFormSettingsSchema = z.object({
  max_per_club: z.coerce.number().int().positive().max(10_000).optional(),
  capacity: z.coerce.number().int().positive().max(100_000).optional(),
  opens_at: z.string().datetime().optional().or(z.literal("")),
  closes_at: z.string().datetime().optional().or(z.literal("")),
  confirmation_message: z.string().max(2_000).optional().or(z.literal("")),
});

export type RegistrationFormSettings = z.infer<
  typeof registrationFormSettingsSchema
>;

export const registrationFormInputSchema = z.object({
  form_fields: z
    .array(registrationFieldSchema)
    .max(40, "Maximum of 40 fields")
    .superRefine((fields, ctx) => {
      const seen = new Set<string>();
      fields.forEach((field, idx) => {
        if (seen.has(field.key)) {
          ctx.addIssue({
            code: "custom",
            message: `Duplicate key "${field.key}"`,
            path: [idx, "key"],
          });
        }
        seen.add(field.key);
      });
    }),
  settings: registrationFormSettingsSchema,
  ticket_price: z
    .string()
    .regex(/^\d+(?:\.\d{1,2})?$/, "Use a positive number")
    .refine((v) => Number(v) > 0, "Ticket price must be greater than 0"),
  early_bird_ticket_price: z
    .string()
    .regex(/^\d+(?:\.\d{1,2})?$/, "Use a positive number")
    .optional()
    .or(z.literal("")),
  is_early_bird_open: z.boolean(),
  is_active: z.boolean(),
});

export type RegistrationFormInput = z.infer<typeof registrationFormInputSchema>;
