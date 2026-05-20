# Leo District 306 D6 — Ticket Platform
## Claude Code Prompts (Module-Wise)

> **Stack:** Next.js 15 (App Router) · TypeScript · Tailwind · shadcn/ui · React Hook Form + Zod · Supabase (Postgres + Auth + Storage) · Upstash Redis · Resend
>
> **How to use:** Feed each module prompt to Claude Code in order. Don't skip — later modules depend on earlier ones. Module 0 must run first.

---

## Project context (paste this once at the start of every Claude Code session)

```
You are building a ticket & member management platform for Leo District 306 D6 (Sri Lanka).

USERS & ROLES
- District officers = users where user_profiles.is_admin = true OR there is a row in
  district_council_members for them in the current (active) council. They can create
  events, manage publications, verify payments, broadcast announcements, see all data.
- Club officers = users with a row in club_executives (President / Secretary / Treasurer
  / etc. via leo_role). They can register members of THEIR club into the platform,
  register members for events, and submit bulk payment proofs.
- Regular Leos = stored in user_profiles but they DO NOT log in. Club officers create
  them. A Supabase auth user is silently created with a random temp password that is
  never shown to anyone (so the FK to auth.users stays valid).

KEY RULES
- Members are added to the platform ONLY by their club officer. No public signup.
- Event registration: club officer selects members of their club and registers them
  for an event. Self-registration is NOT allowed.
- Payment: manual proof upload. One payment_transactions row can cover MULTIPLE
  event_registrations (bulk). Example: ticket is LKR 2000, officer pays LKR 6000 and
  links 3 registrations to that one transaction. Admin verifies and the linked
  registrations flip to payment_status='verified'.
- Early-bird pricing exists per registration form; event_registrations.is_early_bird
  records which tier the registration was made at.

TECH CONVENTIONS
- Next.js 15 App Router, TypeScript strict, Tailwind, shadcn/ui.
- React Hook Form + Zod for every form. Share Zod schemas between client and server.
- Server Actions for mutations (no API routes unless needed by a third party).
- Supabase JS v2. Use @supabase/ssr for App Router (createServerClient,
  createBrowserClient). Service-role client only inside server-only files.
- Upstash Redis for: (1) caching event lists / club profile reads, (2) BullMQ-style
  background jobs for Resend emails so requests don't block.
- Resend emails: event registration confirmation, payment submitted notice to officer,
  payment verified/rejected notice to officer.
- All money in LKR, stored as numeric. Always format with Intl.NumberFormat('en-LK').
- Dates: store UTC, display Asia/Colombo.

DIRECTORY LAYOUT
src/
  app/
    (public)/            -> public site
    (auth)/login         -> login only (no signup page)
    (dashboard)/         -> authenticated app, role-gated in layout
      district/          -> district-officer-only routes
      club/              -> club-officer-only routes
  components/ui/         -> shadcn
  components/<feature>/  -> feature components
  lib/
    supabase/            -> server.ts, client.ts, admin.ts (service role)
    redis.ts             -> Upstash client + cache helpers
    queue.ts             -> email queue (Upstash)
    email/               -> Resend templates + send helpers
    auth/                -> getSession, requireDistrictOfficer, requireClubOfficer
    validators/          -> Zod schemas (shared)
  types/
    database.ts          -> generated Supabase types (run `supabase gen types`)

ALWAYS
- Read /supabase/schema.sql before writing any query, to confirm column names.
- Never expose service-role key to the client. Wrap admin client in 'server-only'.
- Every server action: validate with Zod -> authorize (role + club ownership)
  -> mutate -> revalidatePath. Return { ok, data?, error? }.
- Use TypeScript discriminated unions for action results.
- No `any`. No `// @ts-ignore`. No unhandled promise rejections.
```

---

# Module 0 — Foundation & scaffolding

**Prompt to Claude Code:**

```
Set up the Next.js 15 project foundation for the Leo District 306 D6 ticket platform.

DELIVERABLES
1. Initialize: Next.js 15 App Router, TypeScript strict, Tailwind, ESLint, Prettier.
2. Install: @supabase/supabase-js, @supabase/ssr, @upstash/redis, @upstash/qstash (or
   bullmq + ioredis if you prefer — pick @upstash/qstash since we're on Upstash),
   resend, react-hook-form, @hookform/resolvers, zod, date-fns, date-fns-tz,
   lucide-react, sonner, clsx, tailwind-merge.
3. Init shadcn/ui (new-york style, slate base color, CSS variables). Install these
   components up front: button, input, label, textarea, select, dialog, alert-dialog,
   dropdown-menu, table, badge, card, tabs, toast (sonner), form, checkbox,
   radio-group, skeleton, separator, avatar, sheet, command, popover, calendar.
4. Create the directory layout from the project context.
5. Create src/lib/supabase/{server,client,admin}.ts using @supabase/ssr patterns.
   admin.ts must start with `import 'server-only'`.
6. Create src/lib/redis.ts exporting an Upstash Redis client plus:
     - cache<T>(key, ttlSeconds, loader): Promise<T>
     - invalidate(keyOrPrefix)
7. Create src/lib/email/resend.ts exporting `resend` client and a typed
   `sendEmail({ to, subject, react })` helper.
8. Create src/lib/queue.ts using QStash to enqueue email sends. Provide
   `enqueueEmail(payload)` and an /api/queue/email route handler that verifies the
   QStash signature and sends via Resend.
9. Create src/lib/auth/session.ts:
     - getSession()           -> current Supabase session + user_profiles row
     - getRole()              -> 'district' | 'club' | 'member' | null
     - requireDistrictOfficer() / requireClubOfficer() / requireUser()
       — throw redirect('/login') if unauthenticated, throw notFound() if wrong role.
   "District officer" = user_profiles.is_admin = true OR a row exists in
   district_council_members where category_id/position_type_id ties to the council
   whose start_year <= now <= end_year. Cache this check per request.
10. .env.example with: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY, UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN,
    QSTASH_TOKEN, QSTASH_CURRENT_SIGNING_KEY, QSTASH_NEXT_SIGNING_KEY,
    RESEND_API_KEY, EMAIL_FROM, NEXT_PUBLIC_SITE_URL.
11. Copy the provided SQL schema into /supabase/schema.sql in the repo. Do not run it
    — it's reference only.
12. Generate types: add npm script `db:types` running `supabase gen types typescript
    --project-id $SUPABASE_PROJECT_ID --schema public > src/types/database.ts`.
13. Root layout: Tailwind base, sonner Toaster, font (Inter via next/font), metadata
    title "Leo District 306 D6", favicon placeholder.
14. Minimal `/` page that says "Leo District 306 D6" and links to /login.

ACCEPTANCE
- `npm run build` passes with zero TS errors.
- `npm run dev` boots, `/` renders, `/login` exists (empty page is fine for now).
- `src/lib/supabase/admin.ts` cannot be imported into a client component (server-only
  enforced).
- No secrets committed. .env.example only.
```

---

# Module 1 — Authentication & user management

**Prompt to Claude Code:**

```
Build the authentication layer and user/role plumbing. Read the project context and
/supabase/schema.sql first.

DELIVERABLES

A. Login page (/login)
   - Email + password form (React Hook Form + Zod).
   - Calls a server action `signIn` that uses supabase.auth.signInWithPassword.
   - On success: redirect to /dashboard. On error: toast.
   - No "sign up" link. No "forgot password" yet (stub it as "Contact your club
     officer" link).
   - If already logged in, redirect to /dashboard.

B. Logout
   - Server action `signOut`, button in dashboard header.

C. Middleware (src/middleware.ts)
   - Use @supabase/ssr updateSession pattern.
   - Protect /dashboard/** — redirect unauthenticated users to /login?next=...
   - Public routes: /, /login, /events, /clubs, /council, /publications,
     /api/queue/**.

D. Role helpers (extend src/lib/auth/session.ts from Module 0)
   - getCurrentUserProfile(): joins user_profiles with auth.users metadata, returns
     null if no row.
   - getCurrentClubExecRoles(): returns club_executives rows for the user (a user can
     be exec in multiple clubs across years — return the most recent active one for
     officer permission checks).
   - isDistrictOfficer(userId): true if is_admin OR district_council_members row in
     active council.
   - isClubOfficerOf(userId, clubId): true if club_executives row exists for that
     user_id and club_id.
   - All helpers must use the service-role client when reading across users, never
     anon. Cache results in React `cache()` per request.

E. Dashboard shell (src/app/(dashboard)/layout.tsx)
   - Server component. Calls requireUser().
   - Sidebar shows links based on role:
       District officer: Events, Registrations, Payments, Announcements, Council,
                         Publications, Clubs, Members.
       Club officer:    My Club, Members, Event Registrations, Payments.
       Anyone else (member with login): just a "Profile" page.
   - Header: user avatar (avatar_url), name, club name, logout.
   - Mobile: collapse to Sheet.

F. Profile page (/dashboard/profile)
   - View + edit: name, dob, avatar_url (upload to Supabase Storage bucket
     `avatars`, public read). NIC and mylci_id are read-only (set by officer).
   - Change password form (only if temp_password_changed = false → force them to
     this page on login). After successful change set temp_password_changed = true.

G. Member-creation server action (used by Module 3, define the function now)
   - File: src/lib/actions/members.ts
   - Function: createMemberAccount(input) where input is { name, email, nic, dob,
     mylci_id?, club_id, role? }, validated with Zod.
   - Steps (all server-only, admin client):
       1. Generate a cryptographically random 32-char temp password.
       2. supabase.auth.admin.createUser({ email, password, email_confirm: true,
          user_metadata: { name } }).
       3. Insert into user_profiles with id = auth user id, temp_password_changed
          = false, created_by = current user id.
       4. Return { ok, profile }.
   - Do NOT email the temp password. Do NOT log it. It exists only so the FK is
     satisfied. If we later need to give that member login access, an officer can
     trigger a password reset.
   - Wrap in try/catch; if step 2 succeeds but step 3 fails, delete the auth user
     to avoid orphans.

H. Login redirect logic
   - After login, if temp_password_changed = false → /dashboard/profile?force=pw.
   - Otherwise → ?next= param or /dashboard.

ACCEPTANCE
- I can log in with a Supabase-created user and reach /dashboard.
- Middleware blocks /dashboard when logged out.
- Role helpers return correct values for is_admin / council member / club exec.
- createMemberAccount creates auth + profile atomically; failure cleans up.
- Forced password change works for fresh accounts.
```

---

# Module 2 — District events (create & manage)

**Prompt to Claude Code:**

```
Build the district event management module. District officers only. Schema tables:
district_events, event_registration_forms.

DELIVERABLES

A. /dashboard/district/events  (list)
   - Table: name, event_date, status (draft/published/closed/cancelled), web_publish,
     registrations count, actions.
   - Filters: status, web_publish, date range. Search by name.
   - "New event" button -> /dashboard/district/events/new.

B. /dashboard/district/events/new  and  /[id]/edit
   - Form fields (RHF + Zod): name (req), description (textarea, markdown allowed),
     event_date (date+time -> store as timestamptz UTC), event_time (optional
     display time field if different from event_date — keep both since schema has
     both), location, organizer, contact_info, banner (upload to Supabase Storage
     bucket `event-banners`, store public URL in banner_url), status
     (draft/published/closed/cancelled), web_publish (bool — controls visibility on
     public site).
   - Server action createEvent / updateEvent — district-officer gate.
   - On save: revalidatePath('/dashboard/district/events') and ('/events') if
     web_publish.

C. /dashboard/district/events/[id]  (detail)
   - Tabs: Overview, Registration Form, Registrations, Payments.
   - Overview: read-only summary + Edit / Delete (soft delete = status=cancelled)
     buttons.
   - Registration Form tab — see D.
   - Registrations & Payments tabs are placeholders here; Module 4 & 5 fill them.

D. Registration form builder
   - Schema: event_registration_forms has form_fields JSONB and settings JSONB.
   - Define the JSONB shape in src/lib/validators/registration-form.ts:
       type RegistrationFormField =
         | { key: string; label: string; type: 'text'|'email'|'phone'|'number'; required: boolean }
         | { key: string; label: string; type: 'select'; required: boolean; options: string[] }
         | { key: string; label: string; type: 'checkbox'; required: boolean }
         | { key: string; label: string; type: 'textarea'; required: boolean };
       type RegistrationFormSettings = {
         max_per_club?: number;
         capacity?: number;
         opens_at?: string;       // ISO
         closes_at?: string;      // ISO
         confirmation_message?: string;
       };
   - UI: a builder that lets the officer add/remove/reorder fields. Use a simple
     dnd-kit setup or just up/down buttons — keep it boring and reliable.
   - Pricing fields: ticket_price, early_bird_ticket_price, is_early_bird_open (
     toggle). All stored as text per schema; validate as numeric > 0 server-side.
   - Toggle is_active to publish the form. Only one active form per event — when
     activating one, deactivate the rest for that event (server action handles).

E. Caching
   - Cache event list and event detail in Upstash with key
     `event:list:{status?}:{webpublish?}` and `event:{id}` (TTL 60s).
   - On create/update/delete, invalidate by prefix `event:`.

ACCEPTANCE
- District officer can create, edit, publish, cancel an event.
- Banner upload works and renders.
- Registration form builder saves valid JSONB; reloading the page shows the same
  fields in order.
- Non-district-officer hitting /dashboard/district/events sees notFound.
- Cache invalidation observable (no stale list after edit).
```

---

# Module 3 — Clubs & member registration

**Prompt to Claude Code:**

```
Build club profiles, club executives, and the member-registration flow used by club
officers. Schema: club_profiles, club_executives, user_profiles.

DELIVERABLES

A. District-side club management (/dashboard/district/clubs)
   - List clubs: name, slug, chartered year, member_count, zone, region, is_active.
   - Create / edit club: name, slug (auto from name, editable, unique), club_logo
     (upload), banner_url (upload), chartered (year smallint), zone, region,
     is_active.
   - Assign club executives: pick a user_profile (search by name/email/mylci_id)
     and assign role (President, Secretary, Treasurer, ...) and leo_role (e.g.
     'club_president', 'club_secretary', 'club_treasurer'). created_by = current
     user. Multiple execs per club allowed. End-date concept isn't in schema — keep
     it simple, latest row wins for permission checks.

B. Club officer's "My Club" page (/dashboard/club)
   - Auto-detect their club from their most recent club_executives row.
   - If they hold exec in multiple clubs, show a club switcher (stored in a cookie
     `active_club_id`, validated server-side every request).
   - Show: club banner, logo, name, member count, list of executives, list of
     members (paginated table).

C. /dashboard/club/members
   - List members of the active club: name, email, NIC, DOB, mylci_id, role,
     created_at, status (temp_password_changed).
   - Search + filter.
   - "Add member" button -> dialog with form (name, email, NIC, dob, mylci_id,
     role).
   - On submit: call createMemberAccount from Module 1 with club_id = active club.
     Authorize: caller must be club officer of active_club_id. Reject if email or
     NIC already exists (surface a friendly error).
   - Bulk import via CSV (name,email,nic,dob,mylci_id,role). Validate row by row,
     show a preview table with per-row pass/fail, then commit only valid rows. Run
     creations in a transaction-ish loop with rollback per row (delete auth user
     on profile insert failure). Show progress.
   - Edit member (name, dob, role, mylci_id). Email and NIC are immutable once set
     — show as read-only.
   - Deactivate member: soft-delete via a flag — but schema has no is_active on
     user_profiles. Add a column suggestion in /supabase/migrations/ for review:
        ALTER TABLE public.user_profiles ADD COLUMN is_active boolean DEFAULT true;
     Do NOT auto-run. Just write the migration file and note it in README.

D. Authorization
   - Every server action in this module must call requireClubOfficer() and verify
     active_club_id matches a club_executives row for the user. Otherwise return
     { ok: false, error: 'forbidden' }.

E. Caching
   - Cache `club:{id}` (TTL 120s) and `club:list` (TTL 60s). Invalidate on
     create/update.

ACCEPTANCE
- District officer can CRUD clubs and assign executives.
- Club officer sees only their club and can add members one-by-one and via CSV.
- Member creation flows through Module 1's createMemberAccount and produces an
  auth.users + user_profiles row.
- Trying to add a member to a club you don't run is rejected.
- Migration file for is_active exists but isn't applied automatically.
```

---

# Module 4 — Event registrations (bulk by club officer)

**Prompt to Claude Code:**

```
Build the event registration flow. Club officers register their members for events.
No self-registration. Schema: event_registrations, event_registration_forms,
district_events.

DELIVERABLES

A. Club officer event browser (/dashboard/club/events)
   - Lists district_events where status='published' and the active registration
     form is_active = true.
   - Card per event: banner, name, date, location, ticket price, early bird price
     and badge if is_early_bird_open, capacity left if settings.capacity set,
     closes_at countdown.
   - "Register members" -> /dashboard/club/events/[eventId]/register.

B. Bulk registration page (/dashboard/club/events/[eventId]/register)
   - Top: event summary + price (early bird if open, else regular).
   - Step 1: pick members.
       - Multi-select table of active club members.
       - Show who's already registered for this event (badge "Registered", checkbox
         disabled).
       - Show running count and running total = selected × applicable price.
   - Step 2: fill the dynamic registration form (from form_fields JSONB).
       - Two modes:
           (a) Same answers for everyone — one form, applied to all selected.
           (b) Per-person — render the form once per selected member, tab-style.
       - Validate against the JSONB schema with Zod (build the Zod schema
         dynamically from form_fields in src/lib/validators/dynamic-form.ts).
   - Step 3: review & confirm.
   - On submit (server action `registerMembersForEvent`):
       - Re-authorize club officer of active_club_id.
       - Re-check capacity (settings.capacity) and max_per_club (settings.
         max_per_club) inside a transaction (use Postgres advisory lock keyed on
         event_id to avoid races).
       - For each selected member, insert event_registrations row with
         submission_data JSONB, is_early_bird = current is_early_bird_open,
         payment_status = 'pending', user_agent + ip_address from headers.
       - Skip members already registered (idempotent).
       - Enqueue confirmation emails via the queue (one per member, to the
         member's email).
       - revalidatePath for officer & district views.

C. Officer's registrations dashboard (/dashboard/club/registrations)
   - Filter by event, payment_status, check_in_time.
   - Columns: member, event, registered_at, payment_status, is_early_bird,
     checked_in.
   - Action: "Pay for selected" — opens payment proof upload (Module 5).
   - Action: "Cancel registration" if payment_status in ('pending'). Server-side
     enforce — verified/completed cannot be cancelled by club officer.

D. District officer registrations view (/dashboard/district/events/[id]/registrations)
   - Same table but across all clubs, with club column.
   - Export to CSV.
   - Manual check-in action — sets check_in_time = now() and checked_in_by =
     current user. Only district officers.

E. Confirmation email
   - Template src/lib/email/templates/RegistrationConfirmation.tsx (React Email or
     plain JSX → resend.emails.send with `react`):
       - Member name, event name, date, location, ticket tier (early bird/regular),
         price, payment status note, club name.
   - Triggered by queue worker `/api/queue/email` matching type
     'registration_confirmation'.

ACCEPTANCE
- Officer selects 5 members, fills form, submits, gets 5 event_registrations rows
  with submission_data populated and 5 emails queued.
- Double-submitting doesn't create duplicates (per-member uniqueness inside the
  same event).
- Capacity is respected across concurrent registrations (test by simulating).
- District officer can check members in.
- Member with already-verified payment cannot be cancelled by the officer.
```

---

# Module 5 — Bulk payments & verification

**Prompt to Claude Code:**

```
Build the bulk-payment-proof flow. Club officer pays for multiple registrations in
one transaction. Admin verifies. Schema: payment_transactions, event_registrations
(payment_transaction_id, payment_status, is_early_bird).

DELIVERABLES

A. Officer payment submission (/dashboard/club/payments/new)
   - Step 1: choose event (only events with any pending registrations for this
     club).
   - Step 2: select registrations to cover.
       - Table of this club's registrations for the event where payment_status =
         'pending'. Multi-select.
       - Each row shows: member name, is_early_bird, applicable price (from form),
         and a running total at the bottom.
   - Step 3: enter payment details (bank slip / online transfer / cash deposit):
       - amount (numeric, must equal sum of selected — enforce both client and
         server; allow ±1.00 LKR rounding tolerance, configurable).
       - reference (text), paid_at (datetime), method (bank_transfer / cash_deposit
         / online), notes.
       - Proof upload (image or PDF) → Supabase Storage bucket
         `payment-proofs` (private, signed URLs only).
   - Step 4: review + submit.
   - Server action `submitBulkPayment`:
       1. Re-auth club officer.
       2. Verify all selected registrations belong to this club's members and are
          pending and currently unlinked to a payment_transaction.
       3. Recompute server-side total from the registration's is_early_bird +
          event_registration_forms prices. Reject if mismatch beyond tolerance.
       4. Insert payment_transactions { club_id, event_id, payer_id = current user,
          amount, currency='LKR', proof_url=signed-or-stored path, status='pending',
          details = { method, reference, paid_at, notes, registration_ids: [...] }
          }.
       5. UPDATE event_registrations SET payment_transaction_id = <new id>,
          payment_status='submitted' WHERE id IN (selected).
       6. Enqueue email type 'payment_submitted' to the club officer.
       7. revalidatePath club + district payment views.

B. Officer payments list (/dashboard/club/payments)
   - Table: created_at, event, amount, # registrations covered, status, view proof.
   - Status badges: pending / verified / rejected.
   - Detail page shows the linked registrations and current status.

C. District officer verification (/dashboard/district/payments)
   - Table of all payment_transactions across clubs, filters by status, event, club,
     date.
   - Detail page: full info + proof preview (signed URL, 5-min TTL — generate
     on-demand server action `getProofSignedUrl(transactionId)`).
   - Actions: Verify, Reject (with a required reason → stored in details.rejection_
     reason).
   - On Verify:
       UPDATE payment_transactions SET status='verified', updated_at=now() ...
       UPDATE event_registrations SET payment_status='verified'
         WHERE payment_transaction_id = <id>.
       Enqueue email 'payment_verified' to payer_id.
   - On Reject:
       UPDATE payment_transactions SET status='rejected'.
       UPDATE event_registrations SET payment_status='pending',
         payment_transaction_id=NULL WHERE payment_transaction_id=<id>.
       (Registrations return to pending so officer can re-submit.)
       Enqueue email 'payment_rejected' with reason.

D. Email templates
   - PaymentSubmitted.tsx — "We received your payment proof for <event>, amount LKR
     <x>, covering <n> registrations. We'll review and confirm shortly."
   - PaymentVerified.tsx — "Your payment for <event> is verified. <n> members are
     fully registered."
   - PaymentRejected.tsx — "Your payment for <event> was rejected. Reason: <...>.
     Please re-submit."
   - All triggered through the QStash queue.

E. Concurrency safety
   - Wrap the verify/reject + registration updates in a single Postgres function
     (RPC) `verify_payment(p_transaction_id uuid, p_verifier uuid)` and
     `reject_payment(...)`. Keep server action calling supabase.rpc().
   - Selection step in officer flow: take a row-level lock on candidate
     event_registrations using `SELECT ... FOR UPDATE` inside the RPC
     `submit_bulk_payment` so two officers can't both link the same registration.

ACCEPTANCE
- Officer can pay for 3 members at LKR 2000 each = LKR 6000 with one transaction.
  Registrations flip to 'submitted'.
- District admin verifies; registrations flip to 'verified'; email sent.
- District admin rejects; registrations flip back to 'pending', transaction marked
  rejected, email with reason sent.
- Mismatched totals are rejected at the server.
- Concurrent attempts to pay for the same registration twice: one wins, other gets
  a clean error.
- Proof URLs are not publicly accessible (bucket is private).
```

---

# Module 6 — Announcements

**Prompt to Claude Code:**

```
Build announcements. Schema: announcements (id, content, created_at, created_by,
status).

DELIVERABLES
- /dashboard/district/announcements (district officer only): list, create (markdown
  content, status: draft/published/archived), edit, delete.
- Public visibility: on the homepage, show the latest 5 announcements where
  status='published'.
- /dashboard/club: show a banner with the latest published announcement, dismissible
  per user via localStorage keyed by announcement id.
- Cache `announcements:published` for 60s in Upstash; invalidate on any
  create/update/delete.
- (Email broadcast was de-scoped per requirements — do NOT send emails on publish.)

ACCEPTANCE
- District officer can CRUD announcements with markdown rendering (use
  react-markdown + rehype-sanitize).
- Public homepage shows the latest 5 published items.
- Non-officers get notFound on /dashboard/district/announcements.
```

---

# Module 7 — District council & members directory

**Prompt to Claude Code:**

```
Build the district council management. Schema: district_councils,
district_council_member_types, council_member_categories, district_council_members.

DELIVERABLES

A. /dashboard/district/council
   - List councils by slug (e.g. "2024-25"), with start_year/end_year. The "active"
     council = the one whose [start_year, end_year] contains today's date in Sri
     Lanka.
   - Create / edit council (slug, start_year, end_year). Only one active at a time
     — enforce server-side.

B. /dashboard/district/council/[id]
   - Tabs:
       Categories (council_member_categories): name, slug, display_order,
         is_active. CRUD.
       Position types (district_council_member_types): type_name, sort. CRUD.
       Members (district_council_members): name, slug, photo_url, bio, position_
         title, email, category_id, position_type_id, display_order, is_active.
         CRUD.
   - Member form uploads photo to Supabase Storage `council-photos`.
   - Bulk reorder via drag handle (updates display_order).

C. Public council page (/council)
   - Show active council members grouped by category, ordered by display_order,
     filtered by is_active=true.
   - Each member card: photo, name, position_title, category.
   - Click → /council/[memberSlug] showing bio + email + photo.

ACCEPTANCE
- District officer can build out the council structure (council → categories →
  position types → members).
- Public site renders the active council cleanly grouped.
- Only one council is active at a time.
```

---

# Module 8 — Publications

**Prompt to Claude Code:**

```
Build publications (magazines/newsletters/brochures/reports). Schema: publications.

DELIVERABLES

A. /dashboard/district/publications
   - CRUD: type (enum from schema check), title, slug (auto from title, editable,
     unique), pdf_url (upload to Supabase Storage `publications`), cover_image_url
     (upload to `publication-covers`).
   - List ordered by created_at desc, filter by type.

B. Public site
   - /publications: grid of cards (cover image, title, type badge), filter by type.
   - /publications/[slug]: cover + title + inline PDF viewer (use <object> or
     react-pdf — keep it simple with <object> first) + "Download PDF" button
     pointing at the stored URL.
   - SEO: opengraph image = cover_image_url.

ACCEPTANCE
- District officer can upload a PDF + cover and it appears at /publications.
- Slug is unique and used in the public URL.
- Non-officers cannot reach the dashboard CRUD page.
```

---

# Module 9 — Public-facing site

**Prompt to Claude Code:**

```
Build the public marketing site under (public) route group. No auth required.

DELIVERABLES

A. /  (home)
   - Hero: district name, current council year, CTA "Login" + "Upcoming events".
   - Latest 5 published announcements (markdown render).
   - Next 3 upcoming events (district_events with web_publish=true and event_date
     >= now, ordered ascending). Cards link to /events/[id].
   - Council president callout (member with position_type 'District President' or
     category slug 'top-officers' display_order=1 — make this configurable in code
     comments; pick the first active council member ordered by display_order if no
     clear rule).
   - Latest publication card.

B. /events
   - Grid of all district_events with web_publish=true and status in
     ('published','closed'). Filter: upcoming/past, search by name.
   - Card: banner, name, date, location.

C. /events/[id]
   - Full event details. If registration form is_active and within
     opens_at/closes_at: show "Login as a club officer to register your members"
     CTA → /login?next=/dashboard/club/events/[id]/register.
   - No public registration form.

D. /clubs
   - List of active club_profiles. Card: logo, name, zone, region, member count.
   - /clubs/[slug]: banner, logo, current executives (from club_executives joined
     with user_profiles, active council year), member count, recent events the
     club registered for (count only — do not leak member names publicly).

E. /council and /publications: implemented in Modules 7 & 8.

F. Layout
   - Public header: logo, nav (Home, Events, Clubs, Council, Publications, Login).
   - Footer: address, social links (env vars), copyright current year.
   - Mobile responsive.

G. Caching
   - All public pages: `export const revalidate = 60;` plus Upstash cache for
     anything queried server-side multiple times per render.
   - Invalidate on writes via revalidatePath in the relevant server actions.

H. SEO
   - generateMetadata for each dynamic route (event, club, publication, council
     member).
   - sitemap.ts and robots.ts.

ACCEPTANCE
- Lighthouse perf >= 90 on home and /events.
- All public pages render with no auth.
- Event page hides registration UI from public visitors.
- Cache invalidates when a district officer toggles web_publish.
```

---

# Module 10 — Background jobs & emails (Resend + Upstash)

**Prompt to Claude Code:**

```
Harden the background email queue. By now several modules enqueue emails — this
module makes the queue robust.

DELIVERABLES

A. Queue contract
   - src/lib/queue.ts exports:
       type EmailJob =
         | { type: 'registration_confirmation'; registrationId: string }
         | { type: 'payment_submitted'; transactionId: string }
         | { type: 'payment_verified'; transactionId: string }
         | { type: 'payment_rejected'; transactionId: string; reason: string };
       enqueueEmail(job: EmailJob): Promise<void>
   - Use QStash publishJSON to POST to `${NEXT_PUBLIC_SITE_URL}/api/queue/email`.

B. Worker route /api/queue/email (POST)
   - Verify QStash signature using @upstash/qstash/nextjs `verifySignatureAppRouter`.
   - Switch on job.type:
       - load the related row(s) via admin Supabase client,
       - render the React Email template,
       - resend.emails.send({ from: EMAIL_FROM, to, subject, react }),
       - if registrationId: update event_registrations.confirmation_email_sent =
         true, confirmation_email_sent_at = now(), email_metadata = { id: <resend
         id> }.
   - Retries: rely on QStash retries; return 500 on transient failure.
   - Idempotency: skip send if email_metadata.id already present for that
     registration.

C. Templates (React Email or plain React in src/lib/email/templates/)
   - RegistrationConfirmation.tsx
   - PaymentSubmitted.tsx
   - PaymentVerified.tsx
   - PaymentRejected.tsx
   - Shared layout component with district branding header/footer.
   - All copy in English. Friendly, brief, mobile-friendly.

D. Local dev
   - When QSTASH_TOKEN is missing, enqueueEmail should call the worker handler
     directly (synchronous) so devs without QStash can still test. Gate this on
     process.env.NODE_ENV !== 'production'.

E. Observability
   - Log every send with job type, recipient (masked), Resend message id.
   - Add a tiny `/dashboard/district/system/emails` page listing the 50 most recent
     event_registrations with confirmation_email_sent + sent_at + resend id.

ACCEPTANCE
- Triggering each of the 4 job types from the relevant module results in exactly
  one email sent.
- Replaying a job for the same registration doesn't double-send.
- Worker rejects unsigned requests in production.
- Dev mode (no QStash token) still sends emails synchronously.
```

---

# Module 11 — Hardening: RLS, indexes, observability, polish

**Prompt to Claude Code:**

```
Final hardening pass. Do not change app behavior; lock things down and make it
fast.

DELIVERABLES

A. Supabase RLS
   - Generate SQL in /supabase/migrations/<timestamp>_rls.sql. Do not auto-apply.
   - Policies (sketch — adjust to match helpers):
       user_profiles: SELECT own row; SELECT by district officer; SELECT by club
         officer for members where club_id = their active club. UPDATE own row;
         UPDATE by district officer.
       club_profiles, club_executives: SELECT public for is_active rows; full
         access for district officer; club officer can read their own.
       district_events: SELECT public for web_publish=true AND status='published';
         full access for district officer.
       event_registration_forms: SELECT public for is_active AND parent event
         published; full access district.
       event_registrations: SELECT own row; SELECT by club officer for their
         club's members; SELECT by district officer; INSERT via service role
         only (server actions use service-role client).
       payment_transactions: SELECT for payer's club officers and district
         officers; INSERT/UPDATE via service role only.
       announcements, publications, district_council* : SELECT public for active/
         published rows; full access for district officer.

B. Indexes (add to a migration file)
   - event_registrations(event_id), (user_id), (payment_transaction_id),
     (event_id, payment_status).
   - payment_transactions(event_id, status), (club_id, created_at desc).
   - club_executives(user_id), (club_id).
   - district_council_members(council_id, category_id, display_order),
     (slug).
   - district_events(status, event_date), (web_publish, event_date).
   - announcements(status, created_at desc).
   - publications(type, created_at desc).

C. Error handling polish
   - Global error boundary (error.tsx) per route group. Friendly message + "Report
     this" mailto.
   - Toasts on every server action result (sonner).
   - Empty states for every list (illustration optional, clear copy + primary CTA).

D. Audit logging (lightweight)
   - Create table `audit_log (id bigserial pk, actor_id uuid, action text, entity
     text, entity_id text, metadata jsonb, created_at timestamptz default now())`
     in a migration file.
   - Helper logAudit(actor, action, entity, entityId, metadata). Call from
     verify/reject payment, event publish, member create, club exec assign.
   - District officer view /dashboard/district/system/audit with filters.

E. Performance
   - Use next/image for all banners/logos/avatars.
   - Suspense boundaries on slow lists with skeletons.
   - Avoid N+1: prefer Supabase nested selects (`select=*,club:club_profiles(*)`).

F. Accessibility
   - All forms: labels associated, error messages aria-described.
   - Color contrast AA.
   - Keyboard nav on all dialogs / sheets.

G. Docs
   - README with: setup, env vars, how to seed an initial district admin
     (SQL snippet), how to apply migrations, how to deploy (Vercel + Supabase +
     Upstash + Resend), known limits.

ACCEPTANCE
- RLS migration written and reviewed; app still works via server actions (which
  use service role).
- All migrations live in /supabase/migrations/ with timestamped filenames.
- Indexes added.
- Lighthouse a11y >= 95 on key pages.
- Audit log captures payment verifications and member creations.
- README is enough for a new dev to spin the project up cold.
```

---

## Suggested order & timing

| Order | Module | Reason |
|-------|--------|--------|
| 1 | Module 0 | Everything depends on it |
| 2 | Module 1 | Auth gate for all dashboard work |
| 3 | Module 2 | Events are the core entity |
| 4 | Module 3 | Need clubs + members before they can register |
| 5 | Module 4 | Registrations |
| 6 | Module 5 | Payments link to registrations |
| 7 | Module 10 | Emails — once 4 & 5 exist, harden the queue |
| 8 | Module 6 | Announcements (independent, low risk) |
| 9 | Module 7 | Council (independent) |
| 10 | Module 8 | Publications (independent) |
| 11 | Module 9 | Public site — needs events/clubs/council/publications ready |
| 12 | Module 11 | Final RLS + polish |

## Tips for running these with Claude Code

- Start each session by pasting the **Project context** block.
- Then paste **one module prompt** at a time.
- After each module finishes, run `npm run build` + your own smoke test before moving on.
- Keep `/supabase/schema.sql` checked into the repo so Claude Code can re-read column names without guessing.
- When a module asks for a migration file, review it before applying. Never let an agent run `psql` against your prod DB.