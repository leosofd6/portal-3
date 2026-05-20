import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Next 16 renamed `middleware.ts` to `proxy.ts`. Behaviour is the same:
// runs before every matched route, can rewrite/redirect, refreshes the
// Supabase session cookie so server components see an up-to-date user.

const PROTECTED_PREFIX = "/dashboard";
// Don't bounce signed-in visitors off these auth-only pages.
const AUTH_ONLY_PATHS = new Set(["/login"]);

export async function proxy(request: NextRequest) {
  const response = NextResponse.next({
    request: { headers: request.headers },
  });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Without Supabase env we can't refresh — let the request through unmodified
  // so dev still works while keys are being wired up.
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookies) => {
        for (const { name, value, options } of cookies) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith(PROTECTED_PREFIX) && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("next", pathname + search);
    return NextResponse.redirect(loginUrl);
  }

  if (AUTH_ONLY_PATHS.has(pathname) && user) {
    const dashUrl = request.nextUrl.clone();
    dashUrl.pathname = "/dashboard";
    dashUrl.search = "";
    return NextResponse.redirect(dashUrl);
  }

  return response;
}

export const config = {
  // Run on everything except static assets, image optimisation, favicon,
  // and the QStash webhook route (signature-verified separately).
  matcher: [
    "/((?!_next/static|_next/image|_next/data|favicon.ico|api/queue|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt|xml)$).*)",
  ],
};
