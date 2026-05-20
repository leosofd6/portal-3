import { z } from "zod";

// NIC formats in Sri Lanka: legacy 9 digits + V/X, or new 12 digits.
const NIC_REGEX = /^(?:\d{9}[VvXx]|\d{12})$/;

export const createMemberSchema = z.object({
  name: z.string().min(1, "Name is required").max(120),
  email: z
    .string()
    .min(1, "Email is required")
    .email("Enter a valid email")
    .transform((v) => v.trim().toLowerCase()),
  nic: z
    .string()
    .min(1, "NIC is required")
    .regex(NIC_REGEX, "Enter a valid NIC (e.g. 200012345678 or 871234567V)")
    .transform((v) => v.trim().toUpperCase()),
  dob: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
    .optional()
    .or(z.literal("")),
  mylci_id: z.string().max(60).optional().or(z.literal("")),
  club_id: z.string().min(1, "Club id is required"),
  role: z.string().max(60).optional(),
});

export type CreateMemberInput = z.infer<typeof createMemberSchema>;
