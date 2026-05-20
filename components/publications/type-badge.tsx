import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  PUBLICATION_TYPE_LABELS,
  type PublicationType,
} from "@/lib/validators/publications";

const STYLE: Record<PublicationType, string> = {
  magazine:
    "border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  newsletter:
    "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  brochure:
    "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  report:
    "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  other: "border-muted-foreground/30 bg-muted/40 text-foreground/70",
};

export function PublicationTypeBadge({ type }: { type: PublicationType }) {
  return (
    <Badge
      variant="outline"
      className={cn("font-medium tracking-tight", STYLE[type])}
    >
      {PUBLICATION_TYPE_LABELS[type]}
    </Badge>
  );
}
