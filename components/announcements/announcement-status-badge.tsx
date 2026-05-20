import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AnnouncementStatus } from "@/lib/validators/announcements";

const STYLE: Record<AnnouncementStatus, string> = {
  draft: "border-muted-foreground/30 bg-muted/40 text-foreground/70",
  published:
    "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  archived:
    "border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300",
};

const LABEL: Record<AnnouncementStatus, string> = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

export function AnnouncementStatusBadge({
  status,
}: {
  status: AnnouncementStatus;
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
