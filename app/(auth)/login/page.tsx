import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

import { getSession } from "@/lib/auth/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign in",
};

type SearchParams = Promise<{ next?: string }>;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { next } = await searchParams;

  const session = await getSession();
  if (session) {
    redirect(isSafePath(next) ? (next as string) : "/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-md bg-foreground text-background text-xs font-semibold tracking-tight">
              D6
            </span>
            <span className="text-sm font-semibold tracking-tight">
              Leo District 306 D6
            </span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <div className="w-full max-w-md rounded-2xl border bg-background p-8 shadow-sm">
          <div className="mb-7">
            <h1 className="text-xl font-semibold tracking-tight">
              Sign in to the district portal
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Use the credentials provided by your club officer or the district.
            </p>
          </div>

          <LoginForm next={isSafePath(next) ? next : undefined} />

          <div className="mt-6 flex items-center justify-between text-xs">
            <Link
              className="text-muted-foreground hover:text-foreground"
              href="/"
            >
              ← Back to home
            </Link>
            <span
              className="text-muted-foreground"
              title="Password reset is handled by your club officer."
            >
              Forgot password? Contact your club officer.
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}

function isSafePath(path?: string): path is string {
  if (!path) return false;
  return path.startsWith("/") && !path.startsWith("//") && !path.includes(":");
}
