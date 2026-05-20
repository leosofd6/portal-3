# Leo District 306 D6 — Branding & UX/UI Overhaul
## Claude Code prompts based on the "Embrace the New Era" identity

---

## Brand foundation (paste once at the start of any UI session)

```
This platform represents the Leo District 306 D6 leadership term "Embrace the New
Era — Lead the Way," fronted by District President Leo Anjana Udesh PLM. The
official logo is a stylised teal/cyan phoenix on a deep navy-to-black ground. The
brand language is: bold, modern, optimistic, slightly futuristic, with a faceted /
geometric feeling drawn from the logo's polygonal shapes. Think aurora over deep
water, not corporate stock.

VISUAL LANGUAGE
- Dark-mode-first. Light mode is a clean inverted variant, not the primary surface.
- Hero surfaces have subtle radial / linear glows in cyan-teal on near-black.
- Geometric accents: faceted shapes, thin diagonal lines, hex / chevron motifs
  inspired by the logo's wing facets. Use these sparingly as section dividers,
  card borders, and empty-state illustrations — never as background noise.
- Photography (banners, council photos) is treated with a slight cool tint and
  vignette to live with the palette.
- Motion: confident, short, ease-out. Cards lift 2px on hover, buttons have a soft
  cyan glow on focus, page transitions are 200ms fades. No bouncy springs.

COLOR TOKENS  (use these names, not raw hex, everywhere)
Primary (the cyan-teal hero)
  --brand-50:  #E6F4FA
  --brand-100: #C2E5F2
  --brand-200: #8FD2EA
  --brand-300: #5BBEDF
  --brand-400: #2FA9D2
  --brand-500: #1490BD   /* primary action */
  --brand-600: #0F75A0   /* hover / pressed */
  --brand-700: #0C5C82
  --brand-800: #0A4868
  --brand-900: #06304A

Deep (the navy ground)
  --deep-50:   #E7ECF2
  --deep-100:  #C2CCD8
  --deep-200:  #8A9DB2
  --deep-300:  #556E89
  --deep-500:  #1F3247   /* surface-2 in dark mode */
  --deep-700:  #0F1E2E
  --deep-800:  #0A1622   /* surface-1 in dark mode */
  --deep-900:  #050B12   /* background in dark mode */

Accent (sky highlight from the bird's chest)
  --sky-300:  #8FD9F2
  --sky-400:  #5EC6EA   /* highlights, link underlines, beacons */

Neutrals (light mode)
  --neutral-0:   #FFFFFF
  --neutral-50:  #F7FAFC
  --neutral-100: #EEF3F7
  --neutral-200: #DCE5ED
  --neutral-400: #94A3B8
  --neutral-600: #475569
  --neutral-900: #0F172A

Semantic
  --success: #1FA974  --success-bg: #103D2C
  --warning: #E0A93A  --warning-bg: #3A2C10
  --danger:  #E5484D  --danger-bg:  #3A1014
  --info:    var(--brand-400)

SEMANTIC TOKENS (these are what components actually use)
Dark mode (default)
  --background:        var(--deep-900)
  --surface:           var(--deep-800)
  --surface-elevated:  var(--deep-700)
  --surface-2:         var(--deep-500)
  --border:            rgba(255,255,255,0.08)
  --border-strong:     rgba(255,255,255,0.16)
  --foreground:        #E6EEF5
  --foreground-muted:  #8FA3B8
  --primary:           var(--brand-400)        /* brighter in dark mode for contrast */
  --primary-foreground:#031018
  --ring:              var(--brand-300)
Light mode
  --background:        var(--neutral-0)
  --surface:           var(--neutral-50)
  --surface-elevated:  var(--neutral-0)
  --surface-2:         var(--neutral-100)
  --border:            var(--neutral-200)
  --border-strong:     #B7C5D3
  --foreground:        var(--deep-900)
  --foreground-muted:  var(--neutral-600)
  --primary:           var(--brand-600)
  --primary-foreground:#FFFFFF
  --ring:              var(--brand-500)

TYPOGRAPHY
- Display + headings: "Sora" (geometric, modern, pairs with the logo's facets).
  Weights 500, 600, 700.
- Body + UI: "Inter" variable. 400 / 500 / 600.
- Numeric (prices, counts, IDs): "JetBrains Mono" or Inter tabular-nums for
  alignment.
- Scale (rem):
    display-2xl 3.5    /  line 1.05  /  -0.02em
    display-xl  2.75   /  1.1        /  -0.02em
    display-lg  2.25   /  1.15       /  -0.015em
    h1          1.75   /  1.2        /  -0.01em
    h2          1.375  /  1.25
    h3          1.125  /  1.3
    body        1.0    /  1.55
    small       0.875  /  1.5
    micro       0.75   /  1.4 / +0.04em uppercase for eyebrow labels

ELEVATION
- elevation-1: 0 1px 0 var(--border) inset
- elevation-2: 0 1px 2px rgba(0,0,0,.25), 0 0 0 1px var(--border)
- elevation-3: 0 10px 30px -10px rgba(2,12,22,.6), 0 0 0 1px var(--border)
- glow-primary: 0 0 0 1px var(--brand-500), 0 0 24px -6px var(--brand-500)
  (use ONLY on focused primary CTAs and active stepper dots)

RADII
  --r-sm: 6px   --r-md: 10px   --r-lg: 14px   --r-xl: 20px   --r-2xl: 28px
  Cards default to --r-lg. Modals --r-xl. Pills/badges full.

SPACING
  4px base. Tight inside controls (8–12), generous between sections (32–64).

ICONOGRAPHY
  lucide-react only, 1.5 stroke, 20px default in UI, 16px inline with text.

LOGO USAGE
- Full mark (phoenix + wordmark): public site header, login, splash, emails.
- Phoenix-only glyph: dashboard sidebar, favicon, loading states. Provide an SVG
  monochrome version that takes currentColor for tinted contexts.
- Minimum clear space = height of one wing tip. Minimum size 24px for the glyph,
  120px for the full mark.

VOICE
  Confident, warm, second-person ("you"). Short sentences. Avoid corporate filler.
  Empty states use a single direct line + a primary action ("No events yet.
  Create the first one.").
```

---

# Step 1 — Apply the design system (do this first)

**Prompt to Claude Code:**

```
Adopt the "Embrace the New Era" brand into the existing app. Do not rewrite feature
logic — touch only the theme layer, shared UI primitives, and global layout chrome.

DELIVERABLES

1. Fonts
   - Install via next/font: Sora (weights 500,600,700) and Inter (variable). Expose
     them as CSS variables --font-display and --font-sans on <html>. Add tabular
     -nums utility for prices.

2. Tokens
   - Replace src/app/globals.css with the full token set from the Brand foundation
     block above (color, semantic, radii, elevation, motion variables).
   - Extend tailwind.config.ts theme:
       colors: { brand: {50..900}, deep: {...}, sky: {...},
                 background, foreground, surface, 'surface-elevated', border,
                 'border-strong', primary, 'primary-foreground', ring,
                 success, warning, danger, info } — all bound to var(--token).
       borderRadius: { sm, md, lg, xl, '2xl' } mapped to vars.
       boxShadow: { e1, e2, e3, 'glow-primary' } mapped to vars.
       fontFamily: { sans: ['var(--font-sans)'], display: ['var(--font-display)'] }
       fontSize: the scale above with line-height & tracking pairs.

3. Theme toggle
   - Install next-themes. Default 'dark'. System fallback. Toggle lives in the
     dashboard header and public footer. Persist in cookie via next-themes.

4. shadcn primitives — re-skin (do NOT rewrite their APIs)
   Update CSS / classNames inside these components to use the new tokens:
     button, input, label, textarea, select, dialog, alert-dialog, dropdown-menu,
     table, badge, card, tabs, sonner, form, checkbox, radio-group, skeleton,
     separator, avatar, sheet, command, popover, calendar.
   Specifics:
     - Button variants: primary (brand-500 bg, glow-primary on focus-visible),
       secondary (surface-elevated bg, border), ghost (transparent, hover surface),
       destructive (danger bg), link (brand-400 underline on hover).
       Sizes sm/md/lg, all with tabular-nums for any numeric children.
     - Card: --r-lg radius, surface bg, 1px border, elevation-2; hover lifts
       (translate-y -1px) only when interactive.
     - Input: 40px height, --r-md, border-strong on focus + ring brand-300, inner
       glow on dark mode.
     - Badge variants: neutral, brand, success, warning, danger, info — all use
       low-alpha bg + solid text.
     - Table: sticky header with surface-2 bg, zebra rows only in light mode,
       row hover surface-elevated.
     - Skeleton: shimmer using gradient from surface to surface-elevated, 1.4s.

5. Custom primitives to add under src/components/ui/
   - <Brand /> renders the phoenix glyph (inline SVG, currentColor). Size prop.
   - <BrandLockup /> renders glyph + "Leo District 306 D6" wordmark in Sora 600.
   - <PageHeader title eyebrow actions /> — sticky on scroll, gradient underline
     using brand-500 -> sky-400 at 12% opacity.
   - <StatCard label value delta icon /> — big tabular number, delta arrow tinted
     success/danger.
   - <EmptyState icon title description action /> — centered, 56px lucide icon
     wrapped in a faceted hex frame (SVG decoration in brand-400 at 20% alpha).
   - <SectionDivider /> — a thin diagonal hairline (1px, 30% alpha border) with a
     tiny faceted chevron in the middle.
   - <StepIndicator steps current /> — pill row, current step has glow-primary.
   - <PriceTag amount currency='LKR' size /> — Sora 600, tabular-nums, currency
     in foreground-muted micro caps.

6. Global layout
   - Public header: sticky, surface-elevated bg with backdrop-blur, BrandLockup
     left, nav center, "Login" button right, theme toggle. On scroll past 8px
     add a 1px border-bottom + reduced height.
   - Dashboard sidebar: 256px wide, surface bg, phoenix glyph at top, role-based
     nav with icon + label, active item has a 3px brand-400 left bar +
     surface-elevated bg + subtle glow. Footer of sidebar shows user avatar,
     name, role badge, logout.
   - Mobile: hamburger -> Sheet from left. Header collapses to 56px with just
     glyph + page title.

7. Background ambience (subtle, do not overdo)
   - Add a single fixed-position decorative SVG layer behind dashboard pages: two
     soft radial gradients (brand-500 at 8% top-left, sky-400 at 6% bottom-right)
     on a transparent layer, blurred 80px. Disable on prefers-reduced-motion-no
     pages? No — it's static. Just keep it under z-index 0 and pointer-events
     none.

8. Email template skin
   - Update src/lib/email/templates/_Layout.tsx: 600px container on
     deep-800/neutral-0 bg per recipient theme — actually keep emails LIGHT mode
     only for deliverability, header has BrandLockup centered, brand-500 button
     style, footer with district address. Apply to all 4 transactional templates.

ACCEPTANCE
- Toggling dark/light updates every page with no flash (next-themes attribute
  strategy on <html>).
- All buttons / inputs / cards / dialogs visually match the brand foundation
  (no leftover default shadcn slate).
- Lighthouse a11y still >= 95. Color contrast AA on both themes.
- No feature regressions — run the existing smoke tests.
- Storybook (or a /dashboard/district/system/styleguide route) showing every
  primitive in both themes.
```

---

# Step 2 — Redesign priority screens

For each screen below, paste the **Brand foundation** block first, then the
screen's prompt.

## 2A — Public home (`/`)

```
Redesign the public home page. Keep all existing data sources.

LAYOUT
1. Hero (full-bleed, 90vh on desktop, 70vh mobile)
   - Background: deep-900 base + faceted SVG composition (extract the phoenix
     wing shapes from the logo, scatter at 6% alpha, rotated, behind content).
   - Subtle aurora: two large radial gradients in brand-500 / sky-400 at 14% /
     10% alpha, animated very slowly with CSS keyframes (40s, ease-in-out, will
     -change opacity only — no transform jank).
   - Eyebrow: "EMBRACE THE NEW ERA" in Sora 600, micro size, +0.18em tracking,
     brand-300.
   - H1: "Leo District 306 D6" in Sora 700, display-2xl, foreground.
   - Sub: "Lead the way." display-lg, foreground-muted.
   - Two CTAs: primary "Explore events" -> /events, secondary "Meet the council"
     -> /council.
   - Bottom-right: a 280px phoenix glyph at 18% alpha, lazily fades in.
2. Stat strip
   - 4 StatCards in a row (stack on mobile): Active clubs, Members, Events this
     term, Service hours (placeholder if no data). Numbers in Sora 600, tabular.
3. Announcements rail
   - Section eyebrow "LATEST". 3 cards horizontal-scroll on mobile, grid on
     desktop. Each card: date pill, title, 2-line markdown preview, "Read more".
4. Upcoming events
   - Section eyebrow "WHAT'S NEXT". Up to 3 event cards.
   - Card: 16:9 banner with cool gradient overlay, date chip top-left, name
     (Sora 600 h3), location row with map-pin icon, ticket-price tag, hover lifts.
5. Council president callout
   - Two-column split: left = president photo treated with cool vignette, right
     = name, title, a 3-line message, brand-500 button "Full council".
6. Publications teaser
   - Latest publication: cover image left (with faceted frame border 1px brand
     -400 at 30%), title + type badge + "Read" link right.
7. Footer
   - Logo lockup, address, social, copyright. Hairline divider, micro caps.

INTERACTIONS
- Smooth-scroll for in-page anchors.
- Scroll-spy nothing; the page is short.
- Cards: hover lifts 2px + border becomes border-strong + soft brand glow.

PERFORMANCE
- next/image for all imagery. Hero SVG inlined.
- Aurora animation pauses on prefers-reduced-motion.

ACCEPTANCE
- Renders at 90+ Lighthouse perf on a cold Vercel deploy.
- Dark mode looks like the logo "lives" in the page. Light mode reads cleanly.
- No CLS on hero load.
```

## 2B — Dashboard home (`/dashboard`)

```
Redesign the authenticated dashboard landing. Role-aware: district vs club.

LAYOUT (shared shell)
- PageHeader: eyebrow = role label ("District officer" or "Club officer —
  <club name>"), title = "Welcome back, <first name>". Right side: a primary
  CTA ("Create event" for district, "Register members" for club).

DISTRICT VIEW
1. Row of 4 StatCards: Active events, Pending payments, Registrations this week,
   Active clubs.
2. Two-column grid (3:2):
   - Left col: "Recent registrations" — table-lite (member, event, club, status
     pill, time). Footer link "View all".
   - Right col: "Pending payment verifications" — stacked rows with amount,
     event, club, "Review" button. Empty state with EmptyState component.
3. Full width: "Upcoming events" carousel of event mini-cards.

CLUB VIEW
1. Hero card: club banner + logo + name + member count + a brand button "Register
   for an event".
2. 3 StatCards: Members, Active registrations, Pending payments.
3. "Members needing attention" list (no payment, missing data) with quick CTAs.
4. "Upcoming events you can register for" — event cards with a per-event
   "Register members" button.

VISUAL
- StatCard delta arrows are tinted success / danger.
- Every list has a skeleton during load and an EmptyState when truly empty.
- Use Suspense boundaries per card so the page paints progressively.

ACCEPTANCE
- District officer sees nothing club-specific and vice versa.
- All data loads within 1s on cached requests (Upstash hit).
- Looks balanced on 1440 / 1024 / 390 widths.
```

## 2C — District event create + form builder

```
Redesign /dashboard/district/events/new (and /[id]/edit). Two-column workspace.

LAYOUT
- PageHeader: eyebrow "EVENTS", title "Create event" or "Edit: <name>". Right:
  Cancel + Save buttons (Save is primary with glow on focus).
- Left column (sticky on desktop, 360px): Live preview of the public event card
  + the public event detail hero. Updates as the form changes.
- Right column: Tabs — Details / Registration form / Pricing & access / Banner.

DETAILS TAB
  - Name, description (markdown editor with preview toggle, use @uiw/react-md-
    editor or a minimal textarea + react-markdown side preview).
  - Date + time pickers (shadcn calendar + select), location (text + optional
    map URL), organizer, contact info.
  - Status (segmented control: Draft / Published / Closed / Cancelled) +
    web_publish toggle. Status changes update the live preview's status pill
    instantly.

REGISTRATION FORM TAB
  - Drag-to-reorder list of fields. Each field row: type icon, label, key,
    required toggle, settings (options for select), delete.
  - "Add field" dropdown: Text / Email / Phone / Number / Select / Checkbox /
    Textarea.
  - Right side mini-preview renders the registrant's form exactly as it will
    appear.
  - Settings drawer at the bottom: capacity, max per club, opens_at, closes_at,
    confirmation_message.

PRICING & ACCESS TAB
  - PriceTag inputs for ticket_price and early_bird_ticket_price (LKR).
  - is_early_bird_open toggle + a date input "Early bird ends" if you want to
    add (note in code if schema doesn't support, no migration here).
  - is_active toggle for the form (only one active per event).

BANNER TAB
  - Drag-drop uploader with preview, recommended dimensions hint, file size cap.
  - Crop tool optional — if too much, just enforce dimensions client-side.

INTERACTIONS
- Autosave draft every 5s after a change (debounced) to a draft key in Upstash;
  show "Saved · 3s ago" in the header.
- Unsaved-changes guard on navigation.
- Toasts on save success / failure.

ACCEPTANCE
- Officer can build a full event in under 2 minutes from a clean state.
- Preview matches the public detail page within ~5% visual delta.
- Field reordering persists and survives refresh.
```

## 2D — Bulk event registration (club officer multi-step)

```
Redesign /dashboard/club/events/[id]/register as a polished multi-step flow.

LAYOUT
- Top: StepIndicator with 4 dots: Select members · Fill form · Review · Done.
- Persistent right rail on desktop (320px): running summary
    Event card mini + selected count + applicable price + subtotal + early-bird
    badge.
- Below the rail on mobile: collapsed summary that expands as a sheet.

STEP 1 — SELECT MEMBERS
- Search input with debounce, instant filter on name / NIC / mylci_id.
- Table: checkbox, avatar, name, role, NIC, registered-status badge.
- Bulk select-all-on-page + "select all members" link.
- Members already registered are disabled rows with a "Registered" badge and a
  subtle 50% opacity.
- Footer: "X members selected · LKR <subtotal>" + Next button (disabled until
  >=1 selected).

STEP 2 — FILL FORM
- Mode toggle: "Same answers for all" / "Per member".
- Same mode: a single card with the dynamic form rendered from form_fields.
- Per-member mode: a left-rail list of selected members (each shows a check when
  their form is valid). Center = the form for the selected one. Tab through.
- Validation surfaces inline with red border + danger text under field.
- Footer: Back / Next.

STEP 3 — REVIEW
- Two-column: left = members + filled values (collapsible per member), right =
  the rail summary stays visible.
- "Edit" links jump back to step 2 with the relevant member focused.
- Footer: Back / "Confirm registration" primary button. On click, disable and
  show a loader inside the button + a small status line "Registering 5 of 5...".

STEP 4 — DONE
- Big success card: success icon in a hex frame, "5 members registered for <event>",
  list of names, "Now pay" primary button -> /dashboard/club/payments/new
  preselected with these registrations.

INTERACTIONS
- Keyboard: arrow keys to move between members in step 2 per-member mode.
- All steps survive refresh (persist wizard state in Upstash keyed by user+event
  + 1h TTL).

ACCEPTANCE
- An officer can register 10 members in under a minute without leaving the
  keyboard.
- Capacity errors surface clearly on step 3 with a recovery suggestion.
- Step 4's "Now pay" preselects the just-created registrations in the payment
  flow (state passed via search params or Upstash handoff key).
```

## 2E — Bulk payment proof upload

```
Redesign /dashboard/club/payments/new.

LAYOUT
- StepIndicator: Select registrations · Payment details · Review · Submitted.
- Right rail summary stays through all steps: event, count, computed total,
  payment status indicator.

STEP 1 — SELECT REGISTRATIONS
- Filter by event at top.
- Grouped list by event (collapsible group headers with event banner thumb).
- Each row: member name, registered date, is_early_bird badge, applicable price
  PriceTag.
- Sum updates live in rail.

STEP 2 — PAYMENT DETAILS
- Method radio cards (large tappable cards with icon): Bank transfer / Cash
  deposit / Online transfer. Each reveals the relevant fields.
- Amount input prefilled with the computed total, validated against it (warn if
  outside ±1 LKR tolerance).
- Reference, paid_at, notes.
- Proof upload zone: large drag-drop, accepts image + PDF, shows thumbnail
  preview after upload, replace / remove actions. Spinner overlay while
  uploading to Supabase Storage.

STEP 3 — REVIEW
- Summary card on the left, proof preview on the right (PDF inline or image).
- "Edit" links jump back.
- Submit button primary with glow.

STEP 4 — SUBMITTED
- Status card: "Payment received. Verification usually takes <24h."
- Next-step buttons: "Track this payment" -> detail page, "Pay for more" ->
  /dashboard/club/payments/new.

EMPTY / ERROR
- If no pending registrations exist: EmptyState pointing to "Register members"
  flow.
- Network / server errors surface in a sticky alert at the top with retry.

ACCEPTANCE
- Officer cannot get the total wrong — server-recomputed; client UI matches.
- Proof preview works for both image and PDF.
- Going back from review preserves all form state.
```

## 2F — Public event detail (`/events/[id]`)

```
Redesign the public event page.

LAYOUT
- Hero (60vh): banner image as background with deep-900 60% -> transparent
  gradient overlay. Content bottom-left: date chip, name (display-xl), location
  + organizer row.
- Sticky compact header on scroll: small event name + date + "Login to register"
  CTA.
- Two-column main:
  - Left (2/3): description (rendered markdown), what to expect, who's
    organising, contact section. Use SectionDivider between blocks.
  - Right (1/3 sticky): "Registration" card —
        Ticket tier with PriceTag (early bird if open, otherwise regular).
        Capacity meter if set: filled portion in brand-400, label "X seats left".
        Closes-in countdown (live, updates every minute).
        Primary CTA: if logged in as club officer -> "Register your members"
        deep-linking to the bulk reg flow; otherwise -> "Login as a club officer
        to register" linking to /login?next=...
        Below: small "Add to calendar" link generating an .ics.
- Section: "Other events" — 3 cards.

VISUAL
- Faceted hex motif in the corner of the registration card.
- Date chip uses Sora 600 + tabular-nums.

ACCEPTANCE
- Reads beautifully without auth.
- No registration form leaks to the public.
- Add-to-calendar generates a valid .ics with timezone Asia/Colombo.
```

---

# Step 3 — Cross-cutting polish (last pass)

```
Final polish pass across the app.

DELIVERABLES
1. Empty states everywhere — every list/table has a styled EmptyState with a
   concrete next action.
2. Loading states — every server component uses Suspense + custom skeletons
   matching the final layout (not generic boxes).
3. Error boundaries — per route group with a friendly card: "Something went
   sideways" + retry button + a small mailto for reports.
4. Form errors — never alert-style banners alone; field-level red border +
   description below + summary alert at the top of the form linking to the
   first error.
5. Toasts — sonner styled to match (surface-elevated bg, brand left border for
   info, success/warning/danger variants). All server actions return a result
   that the caller toasts.
6. Focus rings — every interactive element has a visible 2px brand-300 ring on
   :focus-visible. No focus suppression.
7. Motion — global reduced-motion media query disables aurora animation and
   shortens transitions to 0ms.
8. Density toggle — dashboard tables get a Comfortable / Compact toggle in the
   header, persisted in cookie.
9. Print styles — event detail and registration confirmation pages print cleanly
   (white bg, hide chrome, keep banner small).
10. /dashboard/district/system/styleguide route showing every primitive +
    color tokens + typography scale, both themes side by side. Useful for
    review.

ACCEPTANCE
- No raw <div role="alert"> ad-hoc anywhere — use the toast/alert primitives.
- Lighthouse a11y >= 98 on dashboard home and public home.
- prefers-reduced-motion fully respected.
- Styleguide route demonstrates every primitive and both themes.
```

---

## Order to run

1. Step 1 (design system) — non-negotiable first.
2. Step 2A (public home) — sets the visual bar everyone else can copy.
3. Step 2B (dashboard home) — the screen every logged-in user sees.
4. Step 2D + 2E (registration + payment) — these are the workflows that matter
   most to actual operations.
5. Step 2C (event creation) — district-officer-only, fewer users, can wait.
6. Step 2F (public event detail) — important for SEO + sharing.
7. Step 3 (cross-cutting polish).

## Tips when running these

- Run Step 1 fully and commit before any redesign work. Otherwise the redesigns
  will fight an inconsistent token layer.
- After Step 1, screenshot the existing screens — Claude Code is more useful
  when you can paste a "before" and ask for "after" deltas.
- For the aurora and faceted SVG decorations, generate one source SVG file
  (e.g. /public/brand/aurora.svg, /public/brand/facets.svg) and reuse via
  next/image or inline component. Don't let Claude Code re-derive the geometry
  per screen.
- Keep the phoenix glyph as an exported React component
  (src/components/brand/PhoenixGlyph.tsx) that takes size + color props.
```