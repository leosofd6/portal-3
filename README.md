# Leo District 306 D6 — Ticket Platform

The official platform for **Leo District 306 D6 (Sri Lanka)** — event management,
bulk member registration, payment verification, council directory and
publications. Built on Next.js 16, Supabase, Upstash and Resend.

---

## Stack

- **Next.js 16** App Router + TypeScript strict
- **Tailwind 4** + **shadcn/ui** (radix-nova preset)
- **React Hook Form** + **Zod** for every form (validators shared client/server)
- **Supabase** — Postgres + Auth + Storage (`@supabase/ssr` for App Router)
- **Upstash Redis** — read-through cache for hot lists
- **Upstash QStash** — background queue for outgoing emails
- **Resend** — email delivery
- **date-fns + date-fns-tz** — Asia/Colombo handling (UTC storage)

---

## Setup

### 1. Install

```bash
npm install
```

### 2. Configure environment

Copy `.env.example` → `.env.local` and fill in:

| Group | Variables |
|-------|-----------|
| Supabase | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_PROJECT_ID` |
| Upstash Redis | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` |
| Upstash QStash | `QSTASH_TOKEN`, `QSTASH_CURRENT_SIGNING_KEY`, `QSTASH_NEXT_SIGNING_KEY` |
| Resend | `RESEND_API_KEY`, `RESEND_FROM_EMAIL` |
| Site | `NEXT_PUBLIC_SITE_URL` |
| Public footer (optional) | `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_CONTACT_ADDRESS`, `NEXT_PUBLIC_SOCIAL_FACEBOOK`, …`_INSTAGRAM`, `_TWITTER`, `_LINKEDIN`, `_YOUTUBE` |

> **Local dev fallbacks**
> - If `UPSTASH_REDIS_*` is empty, caching no-ops and queries go straight through.
> - If `QSTASH_TOKEN` is empty (and `NODE_ENV !== production`), email jobs dispatch inline instead of going through QStash.
> - If `RESEND_API_KEY` is empty, the queue worker will throw — leave the Resend dep wired before testing the registration confirmation flow.

### 3. Apply migrations

The repo ships every schema change as a timestamped file under
[supabase/migrations/](supabase/migrations/). Apply with the Supabase CLI:

```bash
supabase db push
```

…or paste each `.sql` into the Supabase Studio SQL editor in order. Migrations
are idempotent (`IF NOT EXISTS` / `CREATE OR REPLACE`) so re-running is safe.

| Migration | What it does |
|-----------|--------------|
| `…_user_profiles_is_active.sql` | Adds `is_active` to `user_profiles` for soft member-deactivation. |
| `…_register_members_for_event_rpc.sql` | The Postgres function for bulk registration — advisory lock + capacity + per-club cap + idempotent skip. |
| `…_payment_rpcs.sql` | `submit_bulk_payment`, `verify_payment`, `reject_payment` with row-level locks and total reconciliation. |
| `…_announcements.sql` | Announcements table + status check + indexes. |
| `…_district_council.sql` | Four-table council schema + overlap guard trigger. |
| `…_publications.sql` | Publications table + type check + indexes. |
| `…_audit_log.sql` | Lightweight audit log table + indexes. |
| `…_indexes.sql` | Hot-path indexes the scope calls out. |
| `…_rls.sql` | **Review-only.** Defence-in-depth RLS policies. Read the header comment before applying. |

### 4. Storage buckets

The browser uploads files directly to Supabase Storage; server reads via the
admin client (or signed URLs for private buckets).

| Bucket | Visibility | Used for |
|--------|------------|----------|
| `avatars` | public read | User profile photos |
| `event-banners` | public read | District event banners |
| `club-logos` / `club-banners` | public read | Club branding |
| `council-photos` | public read | Council member photos |
| `publications` / `publication-covers` | public read | PDFs + cover images |
| **`payment-proofs`** | **private** | Bulk-payment proof files. Read only via 5-min signed URLs. |

Suggested storage RLS for `payment-proofs` (authenticated users can upload to
their own club's folder):

```sql
create policy "club execs can upload payment proofs"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'payment-proofs'
    and (storage.foldername(name))[1] in (
      select club_id::text from public.club_executives where user_id = auth.uid()
    )
  );
```

The other buckets only need a public read policy plus authenticated insert; no
SELECT policy is required for `payment-proofs` because the server generates
signed URLs via the service-role client.

### 5. Generate database types

```bash
SUPABASE_PROJECT_ID=<your-id> npm run db:types
```

That writes [types/database.ts](types/database.ts). The repo ships a permissive
placeholder so the project compiles before types are generated.

### 6. Seed the first district admin

There's no public sign-up. Bootstrap the first district admin in three steps:

```sql
-- 1. Create the auth user via the Supabase Auth dashboard
--    (Authentication → Users → Add user). Capture the resulting auth.users.id.

-- 2. Insert a user_profiles row with is_admin = true:
insert into public.user_profiles (id, name, email, is_admin, temp_password_changed)
values ('<auth-uid>', 'Your Name', 'you@example.com', true, true);

-- 3. Sign in at /login.
```

Subsequent district officers can be added by editing their `user_profiles.is_admin`
or by linking them to an active `district_council_members` row.

### 7. Run

```bash
npm run dev
```

Visit `http://localhost:3000`. Sign in at `/login`, then land on `/dashboard`.

---

## Project structure

```
app/
  (auth)/login/             public login form
  council/                  public council + member pages
  clubs/                    public clubs grid + per-club page
  events/                   public events + detail
  publications/             public publications + PDF viewer
  api/queue/email/          QStash worker (verifies signature in prod)
  dashboard/
    layout.tsx              role-aware sidebar + header
    profile/                self-service profile
    club/                   club officer surface
    district/               district officer surface (events, clubs, payments, …)
      system/audit/         audit log
      system/emails/        email observability (Module 10)
  page.tsx                  public homepage
  sitemap.ts / robots.ts    SEO
  error.tsx                 root error boundary
  dashboard/error.tsx       dashboard error boundary

lib/
  supabase/                 server, client, admin (service-role)
  auth/                     session helpers + active-club cookie
  actions/                  server actions (per domain)
  validators/               Zod schemas (shared client/server)
  email/templates/          Resend React templates
  queue.ts / queue-dispatch.ts   QStash producer + worker handler
  redis.ts                  Upstash cache + invalidate
  audit.ts                  logAudit helper

components/
  ui/                       shadcn primitives
  dashboard/                sidebar, user menu, mobile nav
  site/                     public header + footer
  events/ publications/     domain badges + cards
  announcements/            dismissible banner + status badge
  markdown.tsx              safe markdown renderer (react-markdown + rehype-sanitize)

supabase/migrations/        timestamped SQL — see table above
```

---

## Conventions

- **All money** stored as `numeric`, formatted with `Intl.NumberFormat('en-LK')`.
- **All dates** stored as UTC timestamptz, displayed in Asia/Colombo via [`formatColombo()`](lib/format.ts).
- **Server actions** return a discriminated union: `{ ok: true, data } | { ok: false, error }`.
- **Server-only files** mark themselves with `import 'server-only'` — the admin Supabase client, queue dispatcher, etc.
- **Caching** lives in [lib/redis.ts](lib/redis.ts). Mutations call `invalidate('prefix:')` to bust whole groups, plus `revalidatePath()` for ISR pages.
- **Forms** always use React Hook Form + a Zod schema that lives in `lib/validators/`. The same schema validates on submit server-side.
- **Audit log** — call `logAudit(actor, action, entity, entityId, metadata)` from any meaningful write. The helper never throws.

---

## Deploy

### Vercel (recommended)

1. Connect the repo, set every env var from `.env.example`.
2. Add the `NEXT_PUBLIC_SITE_URL` to match the production URL (used for email links + QStash callback URL).
3. The build command stays as `next build`; output is automatic.
4. After deploy, set the QStash worker URL to `https://<your-domain>/api/queue/email` and copy the `QSTASH_CURRENT_SIGNING_KEY` / `QSTASH_NEXT_SIGNING_KEY` into the env.

### Supabase

- **Apply migrations in order** (the filenames sort chronologically).
- The **RLS migration is review-only** — read the header comment before applying. The app uses the service-role client which bypasses RLS, so enabling it is defence-in-depth, not a functional requirement.

### Upstash + Resend

- Upstash Redis + QStash both need their REST URL + tokens in the env.
- Resend needs a verified domain for the `RESEND_FROM_EMAIL` sender.

---

## Known limits

- **Member CSV import** uses an unbatched loop (one auth user created per row). At ~1000+ rows you'll want to introduce batching or a background job — fine for typical club rosters.
- **Council president callout** picks the first member whose position type contains "president". If you have multiple presidents (e.g. ICEP, Conventions) they all qualify — see the comment in [lib/actions/council.ts](lib/actions/council.ts) `getCouncilPresident` to customize.
- **Public PDF viewer** uses `<object>` for inline rendering. Some mobile browsers don't render PDFs inline and will show a download link instead — that's expected.
- **`next/image` not used** for banners/avatars/covers — every image is an `<img>` because covers/banners live across multiple Supabase Storage buckets and dynamic hosts. To opt in, configure `images.remotePatterns` in `next.config.ts` and swap the tags.
- **`/dashboard/district/members`** + **`/dashboard/district/registrations`** sidebar entries are not yet standalone pages — member CRUD lives on the club detail page and registrations live per-event on the event detail page. Add cross-club aggregations in a follow-up if those existing surfaces aren't enough.

---

## Testing checklist (manual)

After applying all migrations and seeding the first admin:

- [ ] Sign in at `/login`.
- [ ] Create a club at `/dashboard/district/clubs/new`.
- [ ] Assign yourself (or another user) as exec of that club.
- [ ] Switch to the **My Club** sidebar section, add a few test members.
- [ ] Create a district event at `/dashboard/district/events/new`, status `published`, web publish on.
- [ ] Build the registration form (Registration form tab on the event detail) with a couple of fields + ticket price.
- [ ] As the club officer, register members at `/dashboard/club/events`.
- [ ] Submit a bulk payment at `/dashboard/club/payments/new` covering some registrations.
- [ ] Verify the payment at `/dashboard/district/payments/[id]` — registrations flip to `verified`.
- [ ] Publish an announcement; confirm it shows on `/` and as the dashboard banner.
- [ ] Create a council year, categories, position types, and a member with a photo.
- [ ] Upload a publication PDF + cover; confirm it shows at `/publications/[slug]`.
- [ ] Inspect `/dashboard/district/system/audit` — payment / event / member / executive activity should be present.
- [ ] Inspect `/dashboard/district/system/emails` — registration confirmation rows should show resend ids.

---

## License

Internal project for Leo District 306 D6. Not a public open-source release.
