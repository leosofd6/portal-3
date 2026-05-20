"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertOctagon, ArrowLeft, RefreshCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface the underlying error in the server logs for ops; client only
    // sees the friendly fallback.
    console.error("[error.tsx] unhandled", {
      digest: error.digest,
      message: error.message,
    });
  }, [error]);

  const contactEmail =
    process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "support@example.com";
  const subject = encodeURIComponent("[D6 Portal] Error report");
  const body = encodeURIComponent(
    `I hit an error on the D6 portal.\n\nError digest: ${error.digest ?? "unknown"}\n\nWhat I was doing:\n`,
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/20 px-6">
      <div className="w-full max-w-md rounded-2xl border bg-background p-8 shadow-sm">
        <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertOctagon className="size-6" />
        </div>
        <h1 className="mt-5 text-xl font-semibold tracking-tight">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          We hit an unexpected error. The team has been notified via the server
          logs — you can also report this directly if it&apos;s blocking you.
        </p>
        {error.digest ? (
          <p className="mt-3 rounded-md border bg-muted/30 px-3 py-2 font-mono text-xs text-muted-foreground">
            Error ref: {error.digest}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-2">
          <Button onClick={reset}>
            <RefreshCcw className="size-4" />
            Try again
          </Button>
          <Button asChild variant="outline">
            <Link href="/">
              <ArrowLeft className="size-4" />
              Go home
            </Link>
          </Button>
          <Button asChild variant="ghost">
            <a href={`mailto:${contactEmail}?subject=${subject}&body=${body}`}>
              Report this
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}
