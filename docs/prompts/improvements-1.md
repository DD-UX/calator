# Product + layout round — reviews earned by staying, real sessions, the details page rebuilt around a side-panel calendar, and a ticket-style confirmation

Paste into Claude Code at the repo root. Part 1 is the findings from hand-testing plus the product decisions that resolve them; Part 2 is the build order. Every numbered item is a set of acceptance criteria — build to them.

**Standing laws:** no full validation ladder (smallest check that proves the change; DD runs the gate when he asks for it), colocated unit test in the same commit as every component/context/helper/hook (single-file runs only), atomic commits, never push, checklist trued as you go, screenshots `.jpg` ≤2000px at `deviceScaleFactor: 1`, no foreground servers or watch modes. Parallel subagents only where they share zero files — one subagent, one feature/workspace, one commit stream.

## Part 1 — findings and decisions

**F1 — Review writing sits inside the shopping context.** `features/stay-details/components/StayDetailsAddReviewForm.tsx` renders an add-review form on the details page. Product decision, now binding: **a review is something you earn by staying.** The details page keeps a READ-ONLY reviews list; writing happens from a dedicated My Reviews page, and only for stays the user has actually stayed at (past booking, checkOut < today, no review yet by this user).

**F2 — My Reviews doesn't exist.** New page: `/reviews`, three tabs, URL-synced (`?tab=`) — **To review** (default; eligible past stays, each with a "Write a review" Dialog), **Written** (the user's reviews with stay link + a status chip for held-for-review ones), **About you** (read-only reviews hosts left about the guest).

**F3 — Reviews are one-way.** Product decision: **places also review guests.** A host's voice about a stay's guest ("Left the cabin spotless, great communication") — read-only, seeded, surfaced in the About you tab. Requires a `guest_reviews` table, deterministic seed, and API.

**F4 — No API exists for the current user's review world.** Needed: `GET /api/users/me/reviews` (written, stay joined), `GET /api/users/me/guest-reviews` (received, stay joined), `GET /api/users/me/reviewable-stays` (past bookings with no review yet — the eligibility feed for To review). All identity server-side.

**F5 — Favorites work without a session.** `getCurrentUserId()` falls back to `DEMO_USER_ID`, so `POST/DELETE /api/favorites` succeed with no cookie. Product decision: **favorites — and every mutation — require being logged in.**

**F6 — `packages/ui` lacks primitives this round needs:** Tabs, Textarea, Avatar (with initials fallback), DropdownMenu.

**F7 — Verify while in there:** the top-bar favorites entry should carry a live count badge fed reactively (favoriting anywhere updates it instantly); the golden-path e2e must not expect review-writing on details after F1 lands.

**F8 — The signed-in user isn't visible and can't leave.** Required: the user's avatar in the header opening a user menu, and a **Log out** that clears the session cookie, lands on `/`, and renders the gate again — with "Continue as" working a second time, no redirect loop.

**F9 — The details page reads as a flat stack, and the calendar hides behind inputs.** Product decision: the details page becomes the classic two-column travel layout with the **calendar always visible in a sticky booking side panel**.

**F10 — The confirmation reads as a success message, not a document.** Product decision: the confirmation becomes an **eTicket** — a keepable, printable travel document.

**F11 — On /stays, search and sort don't share a line.** They stack; they must form a single toolbar row.

**F12 — Pagination ownership is unproven.** It must be server-side — the API returns one page, the client never fetches-all-then-slices. Validate, and fix if it isn't.

**F13 — Favorites reconciliation across navigation is unproven.** Defavoriting on /favorites then returning to /stays (client-side back AND a fresh visit) must show the un-filled heart and correct count everywhere, with no stale cached list. Validate, and fix if it isn't.

## Part 2 — the build

### Wave A — domain (one subagent: db + schemas + sdk + api, one commit stream; runs parallel with Wave B)

1. **Schema:** `guest_reviews` — id, stay_id (FK), user_id (FK), rating (integer 1–5 with CHECK, same law as reviews), body, created_at. Zod contract in `packages/schemas`, `Model = z.infer`, values-first. Append-only Drizzle migration.
2. **Seed:** deterministic guest reviews about Maya authored by the stays from her seeded past bookings (host voice), plus a couple for other users so the data isn't single-purpose. Byte-identical on reset. Ensure Maya's seed includes at least two PAST bookings without a review by her — To review must not be empty on first visit.
3. **API:** the three `users/me` endpoints from F4; `POST /api/stays/[slug]/reviews` stays the write endpoint (moderation unchanged: 201 published / 202 held) but now enforces eligibility server-side — no qualifying past booking, or already reviewed → 403 typed error. Identity from the cookie only.
4. **Session enforcement (F5):** add `requireSessionUserId()` beside `getCurrentUserId()` — reads may keep the demo fallback, but every MUTATION (favorites POST/DELETE, reviews POST, bookings POST) requires the cookie and returns **401** with the standard error shape when absent. Curl-verify: each mutation without a cookie → 401; with cookie → unchanged. Extend `scripts/smoke-api.sh` with these cases.
5. **Log out (F8, API side):** `DELETE /api/session` (or `POST /api/session/logout` if the route convention prefers verbs) clears the `calator_user` cookie, returns 204. Smoke-api case: logout then a mutation → 401.
6. SDK methods + safeParse for everything new; typed 401/403 surfaced as distinct ApiError kinds. Unit tests colocated per law.

### Wave B — UI primitives (parallel with Wave A; owns `packages/ui` only)

Vendor and restyle to tokens, Motion-compliant, storied both themes, per the kit's conventions: **Tabs** (active = `--cal-accent-soft` + ink, TAP preset), **Textarea**, **Avatar** (image → initials fallback on error; optional 2px gold ring prop), **DropdownMenu** (surface-raised, shadow-lg, radius-2xl, keyboard nav, focus return). Stories cover default/hover/focus-visible/disabled.

### Wave C — reviews & session UX (starts when A and B are green; sequential, shared chrome is single-owner)

1. **Details goes read-only (F1):** delete `StayDetailsAddReviewForm` and its render path entirely; the reviews section is list-only. Add a quiet pointer for eligible users: "You stayed here — write your review from **My Reviews**" linking `/reviews`. Update the details unit tests; add one asserting NO form renders even for an eligible user.
2. **`/reviews` — My Reviews** (new feature via the create-feature skill): the three tabs from F2, URL-synced. To review: eligible-stay cards + Dialog write flow (StarRating integer input, Textarea, submit → 201 toast published / 202 toast held-for-review; the stay leaves the tab via imperative refresh of the affected lists, no full reload). Written: rating, body, stay link, held-status chip. About you: host avatar/name/stay link, rating, body, one-line explainer ("Reviews hosts left about your stays"). Every tab: structural-twin skeleton, designed empty state (To review's: "No stays waiting on a review — book your next trip"), error state. CSR doctrine throughout.
3. **The user chip + log out (F8):** header shows the signed-in user — Avatar primitive (photo → initials fallback), name beside it on `md:`+, avatar-only on mobile — triggering the user menu (DropdownMenu): **My Reviews** → `/reviews`, **Favorites** → `/favorites`, separator, **Log out**. Keyboard operable (arrow nav, Esc closes, focus returns to trigger), token-styled both themes. Log out calls the session-clear endpoint via the SDK → client navigates to `/` → the gate renders (its has-cookie redirect must not loop after clearing) → "Continue as" works again. Maya's avatar gets the 2px gold ring.
4. **Favorites affordances gated (F5, UI side):** heart toggles render only when the session exists (CurrentUser context knows); logged-out states never show a heart. The top-bar favorites entry carries a live count badge — heart icon + count between ThemeToggle and the user chip, `aria-label="Favorites (N)"` — updating instantly when favoriting from any surface.
5. **E2E updates (only the affected specs, run individually):** golden path no longer writes a review on details — new flow: details (read-only reviews) → user menu → My Reviews → To review → write → appears in Written; the flagged-review spec moves to the same flow and asserts the held chip; one spec asserts details shows no form for an eligible stay; one spec asserts a mutation without a session cookie → 401 (API-level is fine); one session-lifecycle spec: gate → continue → avatar visible → log out → gate again → continue works a second time.

### Wave D — stay details relayout (after Wave C; owns the stay-details feature. May run parallel with Waves E and F — zero shared files)

1. **Top: gallery.** Full-width, main photo dominant with a thumbnail strip (or 1+4 mosaic on `lg`+, stacked carousel on mobile).
2. **Lightbox carousel:** built on the existing Dialog — clicking any gallery image opens a full-screen carousel starting at that image; prev/next via buttons + arrow keys, swipe on touch, "3 / 8" counter, Esc/backdrop close with focus returned to the clicked thumbnail, body scroll locked, neighbors preloaded so arrowing never shows a blank frame. Motion: translate + fade ~200ms; reduced-motion → crossfade only.
3. **Below, two columns on `lg`+:** main content left (~2/3): title in Fraunces `text-3xl`, meta row (type badge, location, "4.3 avg · N reviews" in gold), description, amenities, then the read-only reviews section. **Right (~1/3): the booking side panel.**
4. **The booking side panel** (`sticky top-[header+16px]`, self-contained Card on the page background — shadow, radius-2xl, no border):
   - **The calendar is always visible inline** — not behind a popover. Check-in/check-out selected directly on it as a range; unavailable dates disabled with the shared disabled treatment; range endpoints in teal, in-range days in `--cal-accent-soft`. Initializes from the search URL's dates (date-continuity rule) and keeps the URL in sync on change (applied state only).
   - Under the calendar: guests selector, then the price math — nightly rate × nights, itemized, total prominent in the gold money treatment — recomputed as the range changes (client preview; the server's number remains the truth at checkout).
   - `lg` teal CTA ("Reserve") with PRESS; disabled until a valid range is chosen, with a one-line hint why.
   - Availability refetch on range change shows inline pending (useDelayedFlag), never a layout jump.
5. **Mobile:** the panel un-sticks and renders as a full-width section after the gallery, with a slim fixed bottom bar (total + "Reserve") that scrolls/opens to it — thumb-reachable.
6. Unit tests: range-selection logic, price-math helper, URL-sync behavior. Update only the e2e specs this flow touches, run only those.

### Wave E — confirmation becomes an eTicket (owns the confirmation feature; parallel with D and F)

Model on a real travel ticket's anatomy — a document, not a toast:

- Header row: "Booking confirmed" + the **reservation code** large and monospace-leaning, with copy-to-clipboard.
- **Trip block, two ends joined by a visual route line:** left = check-in (date, from-time, stay name, location), right = check-out (date, until-time), stay photo as a small thumbnail.
- **Itemized table:** line items (nights × rate), discounts as their own labelled lines, fees if any, then the total — the server-returned numbers verbatim.
- Footer strip: guest name (from `/api/me`), a "keep this for your records" metadata line, CTA pair: "View my trips" / "Back to stays".
- **Print button:** a secondary "Print ticket" button (printer icon, TAP preset) beside the CTAs calling `window.print()`, backed by a print stylesheet: `@media print` hides the app chrome (header, theme toggle, CTAs, the print button itself) and prints ONLY the ticket card — white background, ink text, no shadows, borders where depth was, images allowed — fitting one A4/Letter page. The print output always uses the classic-ink treatment regardless of the active theme (a neon ticket wastes toner and reads wrong on paper). **Links must stay legible on paper:** any link that survives into the print layout (the stay's name at minimum) renders underlined in ink, and prints its destination after the text via `a[href]::after { content: ' (' attr(href) ')' }` in the print stylesheet — as an absolute URL (resolve relative hrefs against the app's public base URL), so the printed ticket still leads somewhere. Verify via Playwright's `emulateMedia({ media: 'print' })` screenshot, size law.
- One Card "ticket" on the page background — consider a subtle perforation divider between trip block and price table. Both themes: printable in classic, appropriately electric in neon.

### Wave F — the stays surface: layout fixes, validations, and polish (owns `packages/ui`, the stays feature, the favorites state, and the stays API pagination path — no other wave touches those files; parallel with D and E. Build in order, cut from the bottom if scope presses — log cuts)

0a. **Search + sort on one line (F11):** merge the search controls and the sort control into a single toolbar row on `md:`+ — search field(s) left, filling the available width, sort select right-aligned at a fixed sensible width. On mobile they may wrap, but as a designed stack with consistent gap, not an accident. Both themes, both viewports, screenshot to verify; no layout jump when results load beneath.

0b. **Server-side pagination, proven (F12):** the stays list endpoint must accept page params (`page`/`limit` or cursor), return only that page plus total metadata, and the client must never fetch-all-then-slice. Evidence standard: navigating pages issues a new `/api/stays` request with the page param, and the response body contains only that page's items. If it's currently client-side, move it server-side (SQL LIMIT/OFFSET in the query, Zod-validated params, 400 on garbage), update SDK + schemas, and add a smoke-api case: page 2 differs from page 1; out-of-range pages return an empty list, not an error. Pagination state follows the applied-URL rule (`?page=`, back/forward restores it).

0c. **Favorites reconciliation, proven (F13):** repro — favorite a stay on /stays → /favorites → defavorite there → back to /stays (client-side back AND a fresh visit) → heart un-filled, count correct, no stale state from a cached list. Defavoriting anywhere must update every consumer (card hearts, details heart, count badge, the /favorites list) without a full reload. If a stale cached response survives back-navigation, fix the reconciliation (refetch on navigation/focus or a shared store) and add one e2e spec covering exactly this loop, run individually.

1. **Heart FAB over the card image:** circular overlay top-right on every stay-card photo — `--cal-surface` ~90% opacity + backdrop-blur, `--cal-shadow-sm`, ≥44px target, PRESS preset, outline idle → `--cal-heart` fill active. Must `stopPropagation`/`preventDefault` so toggling never navigates the card; `aria-pressed` + `aria-label="Save to favorites"`; focus ring visible over imagery in both themes; renders only with a session (F5). The heart leaves the card body/footer, which tightens.
2. **Card flush composition:** padding moves off the Card shell onto Header/Content/Footer so card images run full-bleed to the top radius; audit every Card consumer via Storybook — dialogs and panels that want padding must not regress.
3. **Per-type color coding:** decorative-only token pairs, both themes, AA-checked — classic: hotel `#0f6b62`/`#e2efe9`, apartment `#a97b2f`/`#f3e5c9`, cabin `#4f6b3a`/`#e6ecdd`, unique `#6b4a7a`/`#ece3f0`; neon: cyan / gold / `#00ff88` / `#b967ff` with 12%-alpha softs. `STAY_TYPE_COLOR` value-map in `packages/ui` keyed by the schemas' type enum (imported, never re-declared); Badge gains a `stayType` variant path. Same type = same color on every surface. Never on buttons — the color grammar stands: teal acts, gold informs, the heart loves, type colors classify.
4. **Entrance motion on /stays:** results grid staggers in on load — opacity + `translateY(10px→0)`, ~50ms stagger capped, `once: true` (a reveal never replays), skeleton→content swap must not double-move; reduced-motion → opacity only. E2E projects keep `reducedMotion: 'reduce'` emulation.
5. **Favorites empty state:** designed empty state with a CTA back to `/stays`; page-header count agrees with the top-bar badge.
6. **Metadata style sweep:** every quiet label site-wide uses the deliberate metadata treatment — `text-xs uppercase tracking-wide` ink-muted — not default gray.

### Self-critique pass (mandatory, after each of Waves C–F lands)

Screenshot the affected screens (Playwright MCP, both themes, both viewports, size law) and interrogate: would a boutique-hotel brand ship this? Is the price the second thing you see after the photo? Does depth read without squinting? Do the side panel and calendar feel native or bolted on? Fix, re-screenshot — minimum ×2 on the details page, it is the money screen of this round. First pass always misses: calendar internals against the new panel, focus rings on imagery, the mobile bottom bar overlapping content, tabs against the depth model, toast/empty states.

## Close

Checklist + `docs/decisions.md` updated as you go — record the F1 decision ("reviews are earned by staying; writing lives in My Reviews, never on details") as binding so no future round reintroduces the form. Affected e2e specs updated and run individually — **no full suite, no full ladder.** Report ≤15 lines: each finding F1–F13 → shipped/partial/cut (for F12/F13 state what the validation found: already-correct or fixed, with the evidence — the paged network request, the e2e loop pass), the smoke-api additions, and what DD should hand-test first.
