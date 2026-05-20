"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, ShieldAlert, XCircle } from "lucide-react";
import { toast } from "sonner";

import { rejectPayment, verifyPayment } from "@/lib/actions/payments";
import type { PaymentStatus } from "@/lib/validators/payments";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Props = {
  transactionId: string;
  status: PaymentStatus;
};

export function VerifyRejectCard({ transactionId, status }: Props) {
  const router = useRouter();
  const [verifying, startVerify] = useTransition();
  const [rejecting, startReject] = useTransition();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState("");

  if (status !== "pending") {
    return (
      <div className="rounded-xl border bg-background p-5">
        <p className="text-sm font-semibold tracking-tight">No actions left</p>
        <p className="mt-1 text-sm text-muted-foreground">
          This payment is{" "}
          <strong className="text-foreground">{status}</strong>. No further
          changes can be made from here.
        </p>
      </div>
    );
  }

  function onVerify() {
    startVerify(async () => {
      const result = await verifyPayment({ transaction_id: transactionId });
      if (result.ok) {
        toast.success("Payment verified");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function onReject() {
    if (!reason.trim()) {
      toast.error("Provide a reason");
      return;
    }
    startReject(async () => {
      const result = await rejectPayment({
        transaction_id: transactionId,
        reason: reason.trim(),
      });
      if (result.ok) {
        toast.success("Payment rejected");
        setRejectOpen(false);
        setReason("");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="rounded-xl border bg-background p-5">
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 size-5 text-amber-600 dark:text-amber-400" />
        <div>
          <p className="text-sm font-semibold tracking-tight">
            Awaiting verification
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Review the proof, confirm the amount, then verify or reject. A
            confirmation email goes to the payer in either case.
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button disabled={verifying || rejecting}>
              <CheckCircle2 className="size-4" />
              Verify payment
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Verify this payment?</AlertDialogTitle>
              <AlertDialogDescription>
                All linked registrations will move to{" "}
                <strong>verified</strong> and the payer will get a
                confirmation email.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={verifying}>
                Not yet
              </AlertDialogCancel>
              <AlertDialogAction onClick={onVerify} disabled={verifying}>
                {verifying ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Verifying…
                  </>
                ) : (
                  "Verify"
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <Button
          variant="outline"
          onClick={() => setRejectOpen(true)}
          disabled={verifying || rejecting}
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <XCircle className="size-4" />
          Reject
        </Button>
      </div>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject this payment</DialogTitle>
            <DialogDescription>
              Linked registrations go back to <strong>pending</strong> so the
              club can resubmit. The reason is included in the rejection email.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="reject-reason">Reason</Label>
            <Textarea
              id="reject-reason"
              rows={4}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Proof image isn't legible. Please re-upload."
              disabled={rejecting}
            />
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setRejectOpen(false)}
              disabled={rejecting}
            >
              Cancel
            </Button>
            <Button
              onClick={onReject}
              disabled={rejecting || !reason.trim()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {rejecting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Rejecting…
                </>
              ) : (
                "Reject payment"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
