import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { PaymentStatus } from "@/lib/validators/payments";

const STYLE: Record<PaymentStatus, string> = {
  pending: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  verified:
    "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  rejected: "border-destructive/40 bg-destructive/10 text-destructive",
};

const LABEL: Record<PaymentStatus, string> = {
  pending: "Pending",
  verified: "Verified",
  rejected: "Rejected",
};

export function TransactionStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <Badge
      variant="outline"
      className={cn("font-medium tracking-tight", STYLE[status])}
    >
      {LABEL[status]}
    </Badge>
  );
}
