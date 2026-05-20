import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { RegistrationPaymentStatus } from "@/lib/validators/registrations";

const STYLE: Record<RegistrationPaymentStatus, string> = {
  pending: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  submitted:
    "border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-300",
  verified:
    "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  rejected: "border-destructive/40 bg-destructive/10 text-destructive",
};

const LABEL: Record<RegistrationPaymentStatus, string> = {
  pending: "Pending",
  submitted: "Submitted",
  verified: "Verified",
  rejected: "Rejected",
};

export function PaymentStatusBadge({
  status,
}: {
  status: RegistrationPaymentStatus;
}) {
  return (
    <Badge
      variant="outline"
      className={cn("font-medium tracking-tight", STYLE[status])}
    >
      {LABEL[status]}
    </Badge>
  );
}
