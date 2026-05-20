"use client";

import { useEffect, useState } from "react";
import { Bell, X } from "lucide-react";

import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";

type Props = {
  id: string;
  title: string;
  content: string;
};

const STORAGE_KEY = (id: string) => `dismissed-announcement-${id}`;

// Renders the latest published announcement above the dashboard. Dismissal
// is per-user via localStorage — server doesn't track it. The user sees
// the banner again only when a NEW announcement is published.
export function DismissibleAnnouncementBanner({ id, title, content }: Props) {
  // Start hidden until we read localStorage on the client so the server-rendered
  // HTML doesn't briefly show the banner for users who already dismissed it.
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const dismissed = window.localStorage.getItem(STORAGE_KEY(id));
      setVisible(dismissed !== "1");
    } catch {
      // localStorage unavailable (private mode, etc) — just show the banner.
      setVisible(true);
    }
  }, [id]);

  function dismiss() {
    try {
      window.localStorage.setItem(STORAGE_KEY(id), "1");
    } catch {
      // ignore
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <aside
      className="mb-6 flex flex-col gap-3 rounded-xl border border-foreground/15 bg-foreground/5 px-5 py-4 sm:flex-row sm:items-start sm:gap-4"
      role="region"
      aria-label="District announcement"
    >
      <div className="grid size-9 shrink-0 place-items-center rounded-md border bg-background">
        <Bell className="size-4" />
      </div>
      <div className="flex-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          District announcement
        </p>
        <h3 className="mt-0.5 text-base font-semibold tracking-tight">
          {title}
        </h3>
        <div className="mt-2">
          <Markdown source={content} />
        </div>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={dismiss}
        aria-label="Dismiss announcement"
        className="self-start sm:self-center"
      >
        <X className="size-4" />
      </Button>
    </aside>
  );
}
