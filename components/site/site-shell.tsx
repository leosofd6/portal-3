import Link from "next/link";
import { Button } from "@/components/ui/button";

// lucide-react dropped its brand icons (Facebook/Twitter/etc.) so we ship
// small inline SVGs for the socials we actually use in the footer.
function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.5 21.95v-7.74h2.6l.39-3.02h-2.99V9.26c0-.87.24-1.47 1.5-1.47h1.6V5.08a21.6 21.6 0 0 0-2.34-.12c-2.31 0-3.89 1.41-3.89 4v2.23H7.75v3.02h2.62v7.74h3.13z" />
    </svg>
  );
}
function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" />
    </svg>
  );
}
function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24h-6.65l-5.214-6.815-5.96 6.815H1.694l7.73-8.835L1.254 2.25h6.825l4.713 6.231 5.452-6.231zm-1.161 17.52h1.833L7.084 4.126H5.117l11.966 15.644z" />
    </svg>
  );
}
function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19 0H5a5 5 0 0 0-5 5v14a5 5 0 0 0 5 5h14a5 5 0 0 0 5-5V5a5 5 0 0 0-5-5zM8 19H5V8h3v11zM6.5 6.7a1.75 1.75 0 1 1 0-3.5 1.75 1.75 0 0 1 0 3.5zM20 19h-3v-5.5c0-1.7-2-1.5-2 0V19h-3V8h3v1.4c1-1.85 5-2 5 1.85V19z" />
    </svg>
  );
}
function YouTubeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M23.5 6.2a3 3 0 0 0-2.12-2.12C19.55 3.5 12 3.5 12 3.5s-7.55 0-9.38.58A3 3 0 0 0 .5 6.2C0 8 0 12 0 12s0 4 .5 5.8a3 3 0 0 0 2.12 2.12c1.83.58 9.38.58 9.38.58s7.55 0 9.38-.58a3 3 0 0 0 2.12-2.12C24 16 24 12 24 12s0-4-.5-5.8zM9.6 15.6V8.4l6.4 3.6-6.4 3.6z" />
    </svg>
  );
}

const SOCIAL_LINKS: Array<{
  href: string | undefined;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    href: process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK,
    label: "Facebook",
    icon: FacebookIcon,
  },
  {
    href: process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM,
    label: "Instagram",
    icon: InstagramIcon,
  },
  {
    href: process.env.NEXT_PUBLIC_SOCIAL_TWITTER,
    label: "Twitter / X",
    icon: XIcon,
  },
  {
    href: process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN,
    label: "LinkedIn",
    icon: LinkedInIcon,
  },
  {
    href: process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE,
    label: "YouTube",
    icon: YouTubeIcon,
  },
];

const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
const CONTACT_ADDRESS = process.env.NEXT_PUBLIC_CONTACT_ADDRESS;

// Shared chrome (header + footer) for every public-facing page.
export function SiteShell({ children }: { children: React.ReactNode }) {
  const year = new Date().getFullYear();
  const socials = SOCIAL_LINKS.filter(
    (s): s is { href: string; label: string; icon: typeof s.icon } =>
      typeof s.href === "string" && s.href.length > 0,
  );

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <footer className="border-t">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link href="/" className="flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-md bg-foreground text-background text-xs font-semibold tracking-tight">
                D6
              </span>
              <span className="text-sm font-semibold tracking-tight">
                Leo District 306 D6
              </span>
            </Link>
            <p className="mt-3 text-xs leading-6 text-muted-foreground">
              The official platform of Leo District 306 D6, Sri Lanka. A
              Lions Clubs International district.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Explore
            </p>
            <ul className="mt-3 grid gap-2 text-sm">
              <li>
                <Link href="/events" className="hover:text-foreground">
                  Events
                </Link>
              </li>
              <li>
                <Link href="/clubs" className="hover:text-foreground">
                  Clubs
                </Link>
              </li>
              <li>
                <Link href="/council" className="hover:text-foreground">
                  Council
                </Link>
              </li>
              <li>
                <Link href="/publications" className="hover:text-foreground">
                  Publications
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Contact
            </p>
            <div className="mt-3 text-sm">
              {CONTACT_ADDRESS ? (
                <p className="whitespace-pre-wrap leading-6 text-muted-foreground">
                  {CONTACT_ADDRESS}
                </p>
              ) : (
                <p className="text-muted-foreground">
                  Multiple District 306, Sri Lanka
                </p>
              )}
              {CONTACT_EMAIL ? (
                <p className="mt-2">
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  >
                    {CONTACT_EMAIL}
                  </a>
                </p>
              ) : null}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Follow
            </p>
            {socials.length > 0 ? (
              <ul className="mt-3 flex flex-wrap gap-2">
                {socials.map(({ href, label, icon: Icon }) => (
                  <li key={label}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={label}
                      className="grid size-9 place-items-center rounded-md border text-muted-foreground transition-colors hover:border-foreground/15 hover:text-foreground"
                    >
                      <Icon className="size-4" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-muted-foreground">
                Social links coming soon.
              </p>
            )}
          </div>
        </div>

        <div className="border-t">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p>© {year} Leo District 306 D6. All rights reserved.</p>
            <p className="text-muted-foreground/80">
              Lions Clubs International · Multiple District 306, Sri Lanka
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-md bg-foreground text-background text-xs font-semibold tracking-tight">
            D6
          </span>
          <span className="text-sm font-semibold tracking-tight">
            Leo District 306 D6
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          <Link className="hover:text-foreground" href="/events">
            Events
          </Link>
          <Link className="hover:text-foreground" href="/clubs">
            Clubs
          </Link>
          <Link className="hover:text-foreground" href="/council">
            Council
          </Link>
          <Link className="hover:text-foreground" href="/publications">
            Publications
          </Link>
        </nav>

        <Button asChild size="sm">
          <Link href="/login">Sign in</Link>
        </Button>
      </div>
    </header>
  );
}
