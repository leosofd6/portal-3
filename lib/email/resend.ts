import "server-only";

import { Resend } from "resend";
import type { ReactElement } from "react";

let cached: Resend | null = null;

function getResend(): Resend {
  if (cached) return cached;
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    throw new Error("Missing RESEND_API_KEY");
  }
  cached = new Resend(key);
  return cached;
}

export type SendEmailInput = {
  to: string | string[];
  subject: string;
  react: ReactElement;
  replyTo?: string;
};

export type SendEmailResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const from =
    process.env.RESEND_FROM_EMAIL ??
    process.env.EMAIL_FROM ??
    "Leo D6 <noreply@example.com>";

  const { data, error } = await getResend().emails.send({
    from,
    to: input.to,
    subject: input.subject,
    react: input.react,
    replyTo: input.replyTo,
  });

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Unknown Resend error" };
  }

  return { ok: true, id: data.id };
}
