import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { PaymentStatusBadge } from "@/components/events/payment-status-badge";
import type { PaymentDetail } from "@/lib/actions/payments";
import type { RegistrationPaymentStatus } from "@/lib/validators/registrations";

export function LinkedRegistrationsList({
  registrations,
}: {
  registrations: PaymentDetail["registrations"];
}) {
  if (registrations.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-muted/30 px-6 py-10 text-center text-sm text-muted-foreground">
        No registrations are linked to this transaction.
      </div>
    );
  }

  return (
    <ul className="grid gap-2 rounded-xl border bg-background p-3">
      {registrations.map((r) => {
        const initials = r.member_name
          ? r.member_name
              .split(/\s+/)
              .map((p) => p[0])
              .slice(0, 2)
              .join("")
              .toUpperCase()
          : "?";
        return (
          <li
            key={r.id}
            className="flex items-center justify-between gap-3 rounded-md border bg-background px-4 py-2.5"
          >
            <div className="flex min-w-0 items-center gap-3">
              <Avatar className="size-8">
                <AvatarFallback className="text-xs">{initials}</AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-col leading-tight">
                <span className="truncate text-sm font-medium">
                  {r.member_name ?? "—"}
                </span>
                {r.member_email ? (
                  <span className="truncate text-xs text-muted-foreground">
                    {r.member_email}
                  </span>
                ) : null}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {r.is_early_bird ? (
                <Badge
                  variant="outline"
                  className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                >
                  Early bird
                </Badge>
              ) : (
                <Badge variant="outline">Regular</Badge>
              )}
              <PaymentStatusBadge
                status={r.payment_status as RegistrationPaymentStatus}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
