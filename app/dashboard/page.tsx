import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Building2,
  CalendarDays,
  ClipboardList,
  CreditCard,
  Users2,
} from "lucide-react";

import { getRole, requireUser, type AppRole } from "@/lib/auth/session";
import { listPublishedAnnouncements } from "@/lib/actions/announcements";
import { Button } from "@/components/ui/button";
import { DismissibleAnnouncementBanner } from "@/components/announcements/dismissible-banner";
import { cn } from "@/lib/utils";

export default async function DashboardLanding() {
  const info = await requireUser();
  const role = await getRole();
  const [latest] = await listPublishedAnnouncements(1);

  const displayName =
    info.profile?.name ??
    (info.user.user_metadata as { name?: string } | null)?.name ??
    info.user.email ??
    "there";

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      {latest ? (
        <DismissibleAnnouncementBanner
          id={latest.id}
          title={latest.title}
          content={latest.content}
        />
      ) : null}

      <header className="flex flex-col gap-1.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {role ? subtitleForRole(role) : "Dashboard"}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Welcome, {firstName(displayName)}.
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          {leadForRole(role)}
        </p>
      </header>

      <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {quickLinksForRole(role).map((link) => (
          <QuickLink key={link.href} {...link} />
        ))}
      </section>

      <section className="mt-10 rounded-xl border bg-background p-6">
        <h2 className="text-sm font-semibold tracking-tight">Heads up</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Modules 2–11 build out events, registrations, payments, the council
          directory, and the public site. Until then you're seeing the auth and
          shell foundation only.
        </p>
      </section>
    </div>
  );
}

function firstName(name: string) {
  return name.split(/\s+/)[0] ?? name;
}

function subtitleForRole(role: AppRole) {
  switch (role) {
    case "district":
      return "District officer dashboard";
    case "club":
      return "Club officer dashboard";
    case "member":
      return "Member dashboard";
  }
}

function leadForRole(role: AppRole | null) {
  switch (role) {
    case "district":
      return "Create events, manage clubs and council, verify payments, and broadcast announcements.";
    case "club":
      return "Manage your club's members and register them for upcoming district events.";
    case "member":
      return "Keep your profile information current. Your club officer will handle event registrations.";
    default:
      return "Your role hasn't been provisioned yet. Contact your club or district officer.";
  }
}

type LinkCard = {
  href: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  variant?: "primary" | "default";
};

function quickLinksForRole(role: AppRole | null): LinkCard[] {
  if (role === "district") {
    return [
      {
        href: "/dashboard/district/events",
        title: "Events",
        description: "Create and publish district events.",
        icon: CalendarDays,
        variant: "primary",
      },
      {
        href: "/dashboard/district/payments",
        title: "Payments to verify",
        description: "Review club payment proofs.",
        icon: CreditCard,
      },
      {
        href: "/dashboard/district/announcements",
        title: "Announcements",
        description: "Broadcast district-wide updates.",
        icon: Bell,
      },
      {
        href: "/dashboard/district/clubs",
        title: "Clubs",
        description: "Manage clubs and assign executives.",
        icon: Building2,
      },
      {
        href: "/dashboard/district/members",
        title: "Members",
        description: "Search the district member directory.",
        icon: Users2,
      },
      {
        href: "/dashboard/district/registrations",
        title: "Registrations",
        description: "Cross-club registration ledger.",
        icon: ClipboardList,
      },
    ];
  }

  if (role === "club") {
    return [
      {
        href: "/dashboard/club",
        title: "My Club",
        description: "Overview of your club.",
        icon: Building2,
        variant: "primary",
      },
      {
        href: "/dashboard/club/members",
        title: "Members",
        description: "Add and edit your club's members.",
        icon: Users2,
      },
      {
        href: "/dashboard/club/registrations",
        title: "Event Registrations",
        description: "Register members for events.",
        icon: ClipboardList,
      },
      {
        href: "/dashboard/club/payments",
        title: "Payments",
        description: "Submit bulk payment proofs.",
        icon: CreditCard,
      },
    ];
  }

  return [
    {
      href: "/dashboard/profile",
      title: "Profile",
      description: "Keep your details up to date.",
      icon: Users2,
      variant: "primary",
    },
  ];
}

function QuickLink({
  href,
  title,
  description,
  icon: Icon,
  variant = "default",
}: LinkCard) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex flex-col gap-4 rounded-xl border bg-background p-5 transition-colors",
        variant === "primary"
          ? "border-foreground/15 hover:border-foreground/30"
          : "hover:border-foreground/15",
      )}
    >
      <div className="flex items-center justify-between">
        <div className="grid size-9 place-items-center rounded-md border bg-muted/40">
          <Icon className="size-4" />
        </div>
        <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
      </div>
      <div>
        <p className="text-sm font-medium tracking-tight">{title}</p>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          {description}
        </p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        asChild
        className="-ml-2 self-start px-2"
        tabIndex={-1}
      >
        <span>
          Open
          <ArrowRight className="size-4" />
        </span>
      </Button>
    </Link>
  );
}
