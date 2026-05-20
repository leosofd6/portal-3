import type { AppRole } from "@/lib/auth/session";

// Icon refs travel from a Server Component (the dashboard layout) into Client
// Components (sidebar, mobile nav). Component references aren't serializable
// across that boundary, so we ship icon NAMES and resolve them on the client.
export type IconKey =
  | "dashboard"
  | "events"
  | "registrations"
  | "payments"
  | "announcements"
  | "council"
  | "publications"
  | "clubs"
  | "members"
  | "profile"
  | "settings"
  | "audit"
  | "emails";

export type NavItem = {
  label: string;
  href: string;
  icon: IconKey;
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

const PROFILE: NavItem = {
  label: "Profile",
  href: "/dashboard/profile",
  icon: "profile",
};

function districtGroups(): NavGroup[] {
  return [
    {
      label: "Overview",
      items: [{ label: "Dashboard", href: "/dashboard", icon: "dashboard" }],
    },
    {
      label: "Events",
      items: [
        { label: "Events", href: "/dashboard/district/events", icon: "events" },
        {
          label: "Registrations",
          href: "/dashboard/district/registrations",
          icon: "registrations",
        },
        {
          label: "Payments",
          href: "/dashboard/district/payments",
          icon: "payments",
        },
      ],
    },
    {
      label: "District",
      items: [
        {
          label: "Announcements",
          href: "/dashboard/district/announcements",
          icon: "announcements",
        },
        {
          label: "Council",
          href: "/dashboard/district/council",
          icon: "council",
        },
        {
          label: "Publications",
          href: "/dashboard/district/publications",
          icon: "publications",
        },
      ],
    },
    {
      label: "Clubs",
      items: [
        { label: "Clubs", href: "/dashboard/district/clubs", icon: "clubs" },
        {
          label: "Members",
          href: "/dashboard/district/members",
          icon: "members",
        },
      ],
    },
    {
      label: "System",
      items: [
        {
          label: "Audit log",
          href: "/dashboard/district/system/audit",
          icon: "audit",
        },
        {
          label: "Emails",
          href: "/dashboard/district/system/emails",
          icon: "emails",
        },
      ],
    },
  ];
}

function clubGroups(): NavGroup[] {
  return [
    {
      label: "My club",
      items: [
        { label: "My Club", href: "/dashboard/club", icon: "clubs" },
        { label: "Members", href: "/dashboard/club/members", icon: "members" },
      ],
    },
    {
      label: "Club events",
      items: [
        { label: "Open events", href: "/dashboard/club/events", icon: "events" },
        {
          label: "Registrations",
          href: "/dashboard/club/registrations",
          icon: "registrations",
        },
        {
          label: "Payments",
          href: "/dashboard/club/payments",
          icon: "payments",
        },
      ],
    },
  ];
}

// Single source of truth for which sidebar a role sees.
// A user can be BOTH a district officer and a club officer — in that case
// we surface both sections so they can switch contexts without the URL bar.
export function navGroupsForRole(
  role: AppRole | null,
  options: { hasClubRoles?: boolean } = {},
): NavGroup[] {
  const account: NavGroup = { label: "Account", items: [PROFILE] };

  if (role === "district") {
    return [
      ...districtGroups(),
      ...(options.hasClubRoles ? clubGroups() : []),
      account,
    ];
  }

  if (role === "club") {
    return [
      {
        label: "Overview",
        items: [{ label: "Dashboard", href: "/dashboard", icon: "dashboard" }],
      },
      ...clubGroups(),
      account,
    ];
  }

  return [
    {
      label: "Account",
      items: [
        PROFILE,
        { label: "Settings", href: "/dashboard", icon: "settings" },
      ],
    },
  ];
}
