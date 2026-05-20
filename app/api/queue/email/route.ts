import { NextResponse } from "next/server";
import { verifySignatureAppRouter } from "@upstash/qstash/nextjs";
import { dispatchEmailJob } from "@/lib/queue-dispatch";
import type { EmailJob } from "@/lib/queue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handler(request: Request) {
  let job: EmailJob;
  try {
    job = (await request.json()) as EmailJob;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  try {
    await dispatchEmailJob(job);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[queue/email] dispatch failed", { type: job.type, message });
    // 500 so QStash retries the job.
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

// In production we require the signature. Without a key configured we let
// the handler accept dev traffic so local testing works without QStash.
const POST = process.env.QSTASH_CURRENT_SIGNING_KEY
  ? verifySignatureAppRouter(handler)
  : handler;

export { POST };
