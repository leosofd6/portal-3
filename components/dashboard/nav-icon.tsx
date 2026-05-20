"use client";

import {
  Bell,
  Building2,
  CalendarDays,
  ClipboardList,
  CreditCard,
  FileText,
  History,
  LayoutDashboard,
  Mail,
  ScrollText,
  Settings,
  UserCircle2,
  Users2,
  type LucideIcon,
} from "lucide-react";

import type { IconKey } from "./nav-config";

const ICONS: Record<IconKey, LucideIcon> = {
  dashboard: LayoutDashboard,
  events: CalendarDays,
  registrations: ClipboardList,
  payments: CreditCard,
  announcements: Bell,
  council: ScrollText,
  publications: FileText,
  clubs: Building2,
  members: Users2,
  profile: UserCircle2,
  settings: Settings,
  audit: History,
  emails: Mail,
};

export function NavIcon({
  name,
  className,
}: {
  name: IconKey;
  className?: string;
}) {
  const Icon = ICONS[name];
  return <Icon className={className} />;
}
