import { Badge } from "@/components/ui/badge";
import type { EventStatus } from "@/lib/validators/events";
import { cn } from "@/lib/utils";

const STYLE: Record<EventStatus, string> = {
  draft:
    "border-muted-foreground/30 bg-muted/40 text-foreground/70",
  published:
    "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  closed:
    "border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300",
  cancelled:
    "border-destructive/40 bg-destructive/10 text-destructive",
};

const LABEL: Record<EventStatus, string> = {
  draft: "Draft",
  published: "Published",
  closed: "Closed",
  cancelled: "Cancelled",
};

export function EventStatusBadge({ status }: { status: EventStatus }) {
  return (
    <Badge
      variant="outline"
      className={cn("font-medium tracking-tight", STYLE[status])}
    >
      {LABEL[status]}
    </Badge>
  );
}
