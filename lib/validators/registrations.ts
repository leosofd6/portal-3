import { z } from "zod";

// Modes the wizard can be in for collecting per-member answers.
export const REGISTRATION_FORM_MODES = ["shared", "per_member"] as const;
export type RegistrationFormMode = (typeof REGISTRATION_FORM_MODES)[number];

export const REGISTRATION_PAYMENT_STATUSES = [
  "pending",
  "submitted",
  "verified",
  "rejected",
] as const;
export type RegistrationPaymentStatus =
  (typeof REGISTRATION_PAYMENT_STATUSES)[number];

// What the wizard sends to registerMembersForEvent.
// `submissions` keys:
//   - mode === 'shared'      → exactly one entry under key '_shared'
//   - mode === 'per_member'  → one entry per selected member, keyed by user_id
export const registerMembersInputSchema = z.object({
  event_id: z.string().uuid(),
  registration_form_id: z.string().uuid(),
  member_ids: z
    .array(z.string().uuid())
    .min(1, "Pick at least one member")
    .max(200, "Maximum 200 members per submission"),
  mode: z.enum(REGISTRATION_FORM_MODES),
  submissions: z.record(z.string(), z.record(z.string(), z.unknown())),
});

export type RegisterMembersInput = z.infer<typeof registerMembersInputSchema>;
