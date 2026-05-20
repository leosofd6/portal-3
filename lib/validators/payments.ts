import { z } from "zod";

export const PAYMENT_STATUSES = ["pending", "verified", "rejected"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_METHODS = [
  "bank_transfer",
  "cash_deposit",
  "online",
] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

// LKR rounding tolerance — the scope allows ±1.00 between the user's amount
// and the server-computed total. Centralised here so we can tune it later.
export const PAYMENT_TOLERANCE_LKR = 1;

export const submitBulkPaymentSchema = z.object({
  event_id: z.string().uuid(),
  registration_ids: z
    .array(z.string().uuid())
    .min(1, "Pick at least one registration")
    .max(500, "Too many registrations in one submission"),
  amount: z
    .string()
    .regex(/^\d+(?:\.\d{1,2})?$/, "Enter a positive amount with up to 2 decimals")
    .refine((v) => Number(v) > 0, "Amount must be greater than 0"),
  method: z.enum(PAYMENT_METHODS),
  reference: z
    .string()
    .min(1, "Reference is required")
    .max(200, "Reference is too long"),
  paid_at: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Use the date+time picker"),
  notes: z.string().max(2_000).optional().or(z.literal("")),
  proof_path: z
    .string()
    .min(1, "Upload a proof file first")
    .max(500, "Path is too long"),
});

export type SubmitBulkPaymentInput = z.infer<typeof submitBulkPaymentSchema>;

export const verifyPaymentSchema = z.object({
  transaction_id: z.string().uuid(),
});
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;

export const rejectPaymentSchema = z.object({
  transaction_id: z.string().uuid(),
  reason: z
    .string()
    .min(1, "Reason is required")
    .max(1_000, "Reason is too long"),
});
export type RejectPaymentInput = z.infer<typeof rejectPaymentSchema>;

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  bank_transfer: "Bank transfer",
  cash_deposit: "Cash deposit",
  online: "Online",
};
