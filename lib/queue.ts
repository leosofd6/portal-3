import "server-only";

import { Client } from "@upstash/qstash";

// One source of truth for queued background work. Today it's only email
// dispatch. Modules 4/5/10 add concrete job types.
export type EmailJob =
  | { type: "registration_confirmation"; registrationId: string }
  | { type: "payment_submitted"; transactionId: string }
  | { type: "payment_verified"; transactionId: string }
  | { type: "payment_rejected"; transactionId: string; reason: string };

export type EmailJobType = EmailJob["type"];

let cachedQstash: Client | null = null;

function getQstash(): Client | null {
  if (cachedQstash) return cachedQstash;
  const token = process.env.QSTASH_TOKEN;
  if (!token) return null;
  cachedQstash = new Client({ token });
  return cachedQstash;
}

function workerUrl(): string {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
    "http://localhost:3000";
  return `${base}/api/queue/email`;
}

export async function enqueueEmail(job: EmailJob): Promise<void> {
  const qstash = getQstash();

  // Production path: publish to QStash, worker is invoked over HTTP.
  if (qstash) {
    await qstash.publishJSON({
      url: workerUrl(),
      body: job,
      retries: 3,
    });
    return;
  }

  // Dev path: no QStash token configured, dispatch inline. This lets local
  // testing exercise the email path without standing up a queue.
  if (process.env.NODE_ENV === "production") {
    throw new Error("QSTASH_TOKEN is required to enqueue email in production");
  }

  const { dispatchEmailJob } = await import("./queue-dispatch");
  await dispatchEmailJob(job);
}
