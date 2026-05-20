import type { Metadata } from "next";
import { ShieldAlert } from "lucide-react";

import { requireUser } from "@/lib/auth/session";
import { Separator } from "@/components/ui/separator";

import { ProfileForm } from "./profile-form";
import { PasswordForm } from "./password-form";

export const metadata: Metadata = {
  title: "Profile",
};

type SearchParams = Promise<{ force?: string }>;

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { force } = await searchParams;
  const info = await requireUser();
  const forced = force === "pw";

  const meta = (info.user.user_metadata ?? {}) as { name?: string };
  const initial = {
    name: (info.profile?.name ?? meta.name ?? "").toString(),
    dob: ((info.profile?.dob as string | null | undefined) ?? "").toString(),
    avatar_url: ((info.profile?.avatar_url as string | null | undefined) ?? "")
      .toString(),
    email: info.user.email ?? "",
    nic: ((info.profile?.nic as string | null | undefined) ?? "").toString(),
    mylci_id: (
      (info.profile?.mylci_id as string | null | undefined) ?? ""
    ).toString(),
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <header className="flex flex-col gap-1.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Your account
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Profile
        </h1>
        <p className="text-sm text-muted-foreground">
          Keep your details current. Some fields can only be changed by your officer.
        </p>
      </header>

      {forced ? (
        <div className="mt-6 flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-500/5 px-4 py-3 text-sm">
          <ShieldAlert className="mt-0.5 size-4 text-amber-600" />
          <div>
            <p className="font-medium text-amber-900 dark:text-amber-300">
              Set a new password to continue
            </p>
            <p className="mt-0.5 text-amber-900/80 dark:text-amber-300/80">
              You're using a temporary password. Pick a new one below — we'll
              send you back to your dashboard right after.
            </p>
          </div>
        </div>
      ) : null}

      <section className="mt-8 rounded-xl border bg-background p-6">
        <h2 className="text-base font-semibold tracking-tight">Details</h2>
        <p className="text-sm text-muted-foreground">
          Your name, date of birth and avatar.
        </p>

        <Separator className="my-6" />

        {info.profile ? (
          <ProfileForm userId={info.user.id} initial={initial} />
        ) : (
          <NoProfileNotice />
        )}
      </section>

      <section className="mt-6 rounded-xl border bg-background p-6">
        <h2 className="text-base font-semibold tracking-tight">Password</h2>
        <p className="text-sm text-muted-foreground">
          Choose something only you know — at least 8 characters.
        </p>

        <Separator className="my-6" />

        <PasswordForm forced={forced} />
      </section>
    </div>
  );
}

function NoProfileNotice() {
  return (
    <div className="rounded-md border border-dashed bg-muted/30 px-4 py-6 text-center">
      <p className="text-sm font-medium">No profile row yet</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Your account exists in Supabase Auth but the <code>user_profiles</code>{" "}
        table either isn't in place yet or doesn't have a row for you. Ask your
        officer to provision your profile.
      </p>
    </div>
  );
}
