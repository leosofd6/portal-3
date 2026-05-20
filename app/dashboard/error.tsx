"use client";

import { useEffect } from "react";
import { AlertOctagon, RefreshCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[dashboard/error.tsx] unhandled", {
      digest: error.digest,
      message: error.message,
    });
  }, [error]);

  const contactEmail =
    process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "support@example.com";
  const subject = encodeURIComponent("[D6 Portal] Dashboard error");
  const body = encodeURIComponent(
    `Dashboard error — ref: ${error.digest ?? "unknown"}\n\nWhat I was doing:\n`,
  );

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-6">
      <div className="w-full max-w-md rounded-2xl border bg-background p-8 shadow-sm">
        <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertOctagon className="size-6" />
        </div>
        <h2 className="mt-5 text-lg font-semibold tracking-tight">
          This page failed to load
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The rest of the dashboard is still available. Try reloading this
          section, or jump to the home dashboard.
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
