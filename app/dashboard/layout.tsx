import Link from "next/link";

import {
  getCurrentClubExecRoles,
  getRole,
  requireUser,
  type AppRole,
} from "@/lib/auth/session";

import { SidebarNav } from "@/components/dashboard/sidebar-nav";
import { MobileNav } from "@/components/dashboard/mobile-nav";
import { UserMenu } from "@/components/dashboard/user-menu";
import { navGroupsForRole } from "@/components/dashboard/nav-config";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Belt-and-braces: proxy.ts already gates /dashboard/**, but a layout-level
  // check protects against accidental matcher gaps.
  const info = await requireUser();
  const role = await getRole();
  // A district officer who is also a club exec sees BOTH sections in the
  // sidebar — keeps `/dashboard/club/...` reachable when role resolves to
  // "district" first.
  const execRoles = await getCurrentClubExecRoles();
  const navGroups = navGroupsForRole(role, {
    hasClubRoles: execRoles.length > 0,
  });
  const userMeta = (info.user.user_metadata ?? {}) as {
    name?: string;
    avatar_url?: string;
  };
  const displayName = info.profile?.name ?? userMeta.name ?? null;
  const avatarUrl = info.profile?.avatar_url ?? userMeta.avatar_url ?? null;

  return (
    <div className="flex min-h-screen flex-col bg-muted/20">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:px-6">
          <div className="flex items-center gap-3">
            <MobileNav groups={navGroups} />
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5"
            >
              <span className="grid size-8 place-items-center rounded-md bg-foreground text-background text-xs font-semibold tracking-tight">
                D6
              </span>
              <div className="hidden flex-col leading-tight sm:flex">
                <span className="text-sm font-semibold tracking-tight">
                  Leo District 306 D6
                </span>
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  {role ? roleLabel(role) : "Account"}
                </span>
              </div>
            </Link>
          </div>

          <UserMenu
            name={displayName}
            email={info.user.email ?? null}
            avatarUrl={avatarUrl}
            roleLabel={role ? roleLabel(role) : null}
          />
        </div>
      </header>

      <div className="flex flex-1">
        <aside className="hidden w-64 shrink-0 border-r bg-background md:block">
          <div className="sticky top-[57px] h-[calc(100vh-57px)] overflow-y-auto">
            <SidebarNav groups={navGroups} />
          </div>
        </aside>

        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}

function roleLabel(role: AppRole): string {
  switch (role) {
    case "district":
      return "District officer";
    case "club":
      return "Club officer";
    case "member":
      return "Member";
  }
}
