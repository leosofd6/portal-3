"use client";

import { useTransition } from "react";
import { ExternalLink, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { getProofSignedUrl } from "@/lib/actions/payments";
import { Button } from "@/components/ui/button";

export function ProofViewerButton({
  transactionId,
  variant = "outline",
}: {
  transactionId: string;
  variant?: "outline" | "default" | "ghost";
}) {
  const [pending, startTransition] = useTransition();

  function onClick() {
    startTransition(async () => {
      const result = await getProofSignedUrl(transactionId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      // Open in a new tab. The URL expires in 5 minutes per scope, which is
      // enough for the verifier to look at it without leaving a persistent
      // public link in their browser history.
      window.open(result.data.url, "_blank", "noopener,noreferrer");
    });
  }

  return (
    <Button
      type="button"
      variant={variant}
      size="sm"
      onClick={onClick}
      disabled={pending}
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <FileText className="size-4" />
      )}
      View proof
      <ExternalLink className="size-3.5" />
    </Button>
  );
}
