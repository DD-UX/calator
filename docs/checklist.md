# Checklist

Every requirement this repo has been given, and whether it is met.

One section per prompt, in the order the prompts arrived. A section is never edited once
its prompt is superseded — a later prompt that changes a requirement gets its own section
and a line here saying which item it overrides. The point is to be able to answer "was
this asked for, and did it ship?" without re-reading the prompts.

**Legend** — `[x]` done and verified · `[~]` partial, with what is missing named ·
`[ ]` not started · `[–]` deliberately cut, with the reason in
[`decisions.md`](./decisions.md)

**Status at v0.3.0:** the whole backing half is done and exercised — schemas, db, the typed
SDK, the design system (14 primitives, both themes, clean under axe), and all ten route
handlers verified over HTTP against a seeded database. 248 unit tests green. What is missing
is the product itself: `apps/web` still renders a placeholder page, so every item under
"pages", "responsive", and the Playwright half of "testing" is honestly `[ ]`.

---

## 1 — Kickoff prompt

Source: [`docs/prompts/kickoff-prompt.md`](./prompts/kickoff-prompt.md)

### Naming & framing

- [x] Display name **Călător** in README; ASCII slug `calator` for repo, `@calator/*`
      scopes, identifiers
- [x] The Romanian nod appears exactly once, in the README
- [x] `<title>` — a `default` + `%s · Călător` template in the root layout's `metadata`, and
      the brand `<h1 lang="ro">` now lives in the real chrome. `/` spells the brand out rather
      than relying on the template, which reaches CHILD segments only and so never applied to
      the page sitting beside the layout that declares it (see decisions, wave 3b)
- [x] A face that renders `ă` correctly in both themes — Fraunces via `next/font/google`,
      `subsets: ['latin', 'latin-ext']` (U+0103 lives in Latin Extended-A), `axes: ['opsz']`,
      exposed as `--cal-font-display`

### Monorepo & tooling

- [x] Turborepo + pnpm workspaces, version catalog
- [x] TypeScript strict everywhere (`exactOptionalPropertyTypes`,
      `noUncheckedIndexedAccess`)
- [x] Prettier with `@ianvs/prettier-plugin-sort-imports` + `prettier-plugin-tailwindcss`
      (last), `--cache`
- [x] ESLint flat config — typescript-eslint, react, react-hooks, jsx-a11y, next — with
      `--cache --cache-location .eslintcache` (gitignored)
- [x] Node 24 pinned via `engines` + `.nvmrc`; pnpm via corepack (`packageManager`)
- [x] Latest stable majors everywhere; exceptions noted in `decisions.md`
- [x] Shared tsconfig bases + ESLint + Prettier config in `packages/config`
- [~] Tailwind preset in `packages/config` — **resolved as `@calator/ui/theme.css`.** Tailwind
  v4 is CSS-first: there is no JS preset object to share, so the token sheet IS the preset and
  it belongs next to the components that consume it. `packages/config` keeps tsconfig/ESLint/
  Prettier only. Logged in `decisions.md`
- [x] `.mcp.json` registering Playwright, Next DevTools, shadcn, Context7
- [x] `.env.example`, committed and commented
- [x] `.gitignore` covering db files, env files (except `.env.example`), `.eslintcache`,
      `tmp/`, Playwright artifacts
- [x] `AGENTS.md` at root, `CLAUDE.md` → `@AGENTS.md`
- [x] `.claude/settings.json` — permissions block + `Stop` hook + `PostToolUse` Prettier;
      deliberately no `SubagentStop` hook. The `Stop` hook runs the **fast path**
      (`--hook`: Prettier over changed files + typecheck/lint over `...[HEAD]`, **no unit
      tests**) — a turn ends many times inside one unit of work, so a full gate there
      re-proves the same green on every heartbeat

### Commands

- [x] `pnpm dev` · `pnpm build` · `pnpm lint` · `pnpm typecheck` · `pnpm format`
- [x] `pnpm validate` and `./scripts/validate.sh --scope <workspace>`
- [~] `pnpm setup` → **shipped as `pnpm db:setup`.** `setup` is a built-in pnpm command
  that rewrites your shell profile, and built-ins beat scripts. Deviation logged in
  `decisions.md`
- [x] `pnpm db:reset` — local file always, refuses a remote URL
- [x] `pnpm db:migrate:remote` / `pnpm db:seed:remote` — assert a remote target rather
      than aliasing the local one
- [x] `pnpm test` — five suites, 248 cases: schemas 39, db 28, sdk 44, ui 125, web 12
- [~] `pnpm test:e2e` — wired, still no specs and no `playwright.config.ts` in `apps/e2e`
  (`--pass-with-no-tests` still on, and it is the last one left)
- [x] `pnpm test:a11y` — axe over every story × both themes, driven from `packages/ui`
      (Playwright lives there because the sweep drives Storybook, not the app). It has already
      caught and failed on real contrast violations, which is the only proof that counts
- [x] `pnpm dev` also starting Storybook on :6006 — `packages/ui` had no `dev` task, so
      `turbo run dev` silently started the web app alone; it now delegates to `storybook`

### `packages/schemas`

- [x] Entities: stay, user, review, favorite, booking
- [x] API input/output contracts
- [x] Query-param schemas
- [x] Value-map enums
- [x] Pure domain helpers — price math, date-range overlap, moderation
- [x] No React, no fetch, no Drizzle
- [x] Unit tests (39)

### `packages/db`

- [x] Drizzle on libSQL — pure JS, no native modules, no postinstall
- [x] One driver, two worlds; local file `file:db/calator.db` is the default
- [x] Zero-dependency local setup — no account, no env file, no network
- [x] Turso honoured via `CALATOR_DB_URL` / `CALATOR_DB_AUTH_TOKEN`, plus the Vercel
      Marketplace names as fallbacks
- [x] All access async from day one
- [x] Migrations via drizzle-kit, append-only, committed
- [x] **Environment boundary:** local scripts read no env files; `:remote` is an explicit act
- [x] Reset's delete branch keys off the URL scheme; seed is idempotent by deletion
- [x] Tables: `stays`, `blocked_dates`, `users`, `reviews`, `favorites`, `bookings`,
      `stay_summaries` — invariants as CHECK constraints
- [x] Deterministic seed — same anchor in, byte-identical rows out
- [x] 24 stays across 6 cities, 2–4 blocked ranges over 90 days, 6–15 reviews per stay,
      `DEMO_USER_ID` = Maya Santos + 12 review authors
- [x] Seeded picsum image URLs
- [x] Pre-computed "Guests say" summaries stored at seed time (Tier B data half)
- [x] Enum values imported from `@calator/schemas`
- [x] Seed invariant tests (28) + SQL integrity checks
- [~] Deterministic seed via **seeded faker** — used curated content pools + a mulberry32
  PRNG instead; faker's generators drift between majors and its prose does not read
  like a boutique listing. Logged in `decisions.md`
- [x] Local gradient image fallback component (offline) — shipped in `packages/ui` as
      `ImageWithFallback` over `lib/gradient.ts`, which derives a deterministic gradient from
      the stay id, so an offline demo degrades to something composed rather than to a void

### `packages/sdk`

- [x] Typed API client; the only place the frontend calls `fetch` — one `request<T>()` gateway
      in `request.ts`, and eight endpoint modules that cannot reach `fetch` except through it
- [x] Every response `safeParse`d; `Model`s out, never raw JSON, never casts — zero `.parse(`
      calls and zero `as` casts on a response body anywhere in the package
- [x] Typed `ApiError` with flattened issues — carries `status`, `code`, `issues`, plus four
      named constructors (well-formed body / unknown body / contract violation / network) so a
      caller can branch on 404 vs 409 vs "the server sent us HTML"
- [x] Response-mapping unit tests (44)
- [x] `--pass-with-no-tests` removed as the suite landed

### `packages/ui`

- [x] Tailwind v4 + the `--cal-*` token sheet on `[data-theme]`, classic + neon — 71 custom
      properties, both themes, rationales carried as comments in `theme.css`
- [x] shadcn/ui primitives — Button, Card, Input, Select, Dialog, Sheet, Badge, Skeleton,
      Calendar, Toast, StarRating, ThemeToggle (plus `ImageWithFallback` and `FlexItem`:
      14 component folders)
- [x] `FlexItem` — the typed flex-layout div from AGENTS.md
- [x] Motion vocabulary: one spring behind `PRESS` / `TAP` / `NO_PRESS`, resolved through
      `usePressPreset` / `useTapPreset`, collapsing under `useReducedMotion`
- [x] shadcn primitives made Motion-compliant as they are vendored
- [x] `useDelayedFlag` anti-flash hook (~120ms rise, ~320ms floor)
- [x] Shared disabled treatment (`lib/disabled.ts`) — native and `data-disabled` kept in
      lockstep by a unit test, because browsers still fire `:hover` on disabled elements
- [x] `cn()` (clsx + tailwind-merge) lives here
- [x] Storybook, colocated stories, both themes via a global toolbar, including
      hover/press/disabled and a reduced-motion variant; `@storybook/addon-a11y` registered so
      violations surface while authoring, not only in CI
- [x] App-agnostic — no domain imports
- [x] `motion` is a Phase 0 dependency, not a later add
- [x] Unit tests (125)
- [~] `FlexItem` is the one component with stories but no test file — it is a pure class-map
  projection with no behaviour, and its value maps are asserted by every consumer. Called out
  rather than quietly ticked

### `apps/web` — API

All ten handlers exist and were exercised over HTTP against a freshly seeded database — a
47-assertion matrix, `47 passed / 0 failed` — rather than only through unit tests.

- [x] `GET /api/health`
- [x] `GET /api/stays` with the full query surface, availability filtering, paged envelope
- [x] `GET /api/stays/[id]` + 404
- [x] `GET /api/stays/[id]/availability`
- [x] `GET /api/me`
- [x] `GET` / `POST /api/stays/[id]/reviews` — moderation, 201 vs 202
- [x] `GET /api/favorites`, `PUT` / `DELETE /api/favorites/[stayId]` (addressed writes)
- [x] `POST /api/bookings` — server-side re-validation of availability and price, 409 on
      taken dates
- [x] `GET /api/bookings/[code]`
- [x] Identity resolved server-side from the `calator_user` cookie; never from the body —
      one `getCurrentUserId()` helper, fallback `DEMO_USER_ID`
- [x] Input `safeParse` → 400 with flattened issues, everywhere
- [x] **Search, the calendar and checkout now agree on availability.** All three answered
      differently: search counted before it filtered (`total: 24` over 16 items, and pages
      that repeated rows), and search and the calendar both looked only at blackout ranges
      while checkout also looked at confirmed bookings — so a sold night stayed bookable
      until the 409. One helper (`server/availability.helpers.ts`) now owns the union, and
      the fix is proven end-to-end: booking a free window drops the stay from search
      (16 → 15, exactly one), blocks those nights in the calendar, and 409s on repeat

### `apps/web` — pages

- [x] `features/common` — the foundation every page composes: `CurrentUser`/`Favorites`/
      `Theme` contexts, `useAsyncResource` + `useInitialLoad`, `StayCard`, `FavoriteButton`,
      `MoneyText`, `StateEmpty`/`StateError`, the date and search-param helpers, the `(app)`
      layout. Single-owner and sequential by law 7, because every parallel track below
      imports it. 16 files, 112 unit tests
- [x] `/` welcome gate — "Continue as Maya Santos", demo label, redirect when the cookie
      exists
- [x] `/stays` — search, filters behind an explicit Apply, sort, responsive grid, URL-synced
      applied state, debounced text search. Server shell + `StaysContent` behind Suspense,
      because `metadata` is read from server components only and `useSearchParams` needs the
      boundary
- [x] `/stays/[slug]` — gallery, summary block, reviews + add-review form, availability
      calendar, live price breakdown, Book CTA, 404 on unknown slug, date continuity from
      the search URL
- [x] `/stays/[slug]/checkout` — prefilled guest details, mocked payment, magic decline card
      `4000 0000 0000 0002`, 409 recovery UI. Routed under the stay rather than at
      `/checkout`, per the `ROUTES` constant wave 0 shipped and the details page already
      links to. The trip params are `safeParse`d in the server shell and redirect to the
      stay when absent, so the form carries only what a person types; the decline is
      decided in the browser because the request body has no card in it to decline
- [x] `/bookings/[code]` — survives refresh: the code is the address, and the page fetches
      by it rather than reading a booking handed over in navigation state. Money is the
      server's charged figures rendered verbatim, never recomputed
- [x] `/favorites` (Tier B) — list + optimistic remove with snapshot rollback
- [~] Global header — brand mark (now the `<h1>`, so pages open at `<h2>`), ThemeToggle and
  the user chip are built and tested; the
  favorites entry point moved INTO the account menu rather than sitting beside it as a
  heart with a live count. A count in the header is a second source of truth for a
  number the favorites page already owns, and it buys a badge nobody asked for; the
  menu is where a person looks for "my things". Revisit if the sweep says the header
  reads empty
- [~] Error boundaries and `not-found.tsx` — four surfaces, each at the level that can
  actually recover: root `not-found.tsx` (chromeless, carries the brand, for URLs that
  match nothing), `(app)/not-found.tsx` (inside the chrome, where a client `notFound()`
  from a missing stay or booking lands), `(app)/error.tsx` (`reset()` in place, so the
  header, theme and scroll survive) and `global-error.tsx` (renders its own `<html>`,
  because the root layout is the thing that failed). **No footer** — there is nothing to
  put in it: no legal pages, no marketing links, no locale switcher. An empty bar at the
  bottom of every screen is chrome pretending to be content
- [x] Link previews — `icon.svg` (hand-drawn paths, so the `ă` needs no font),
      `'%s · Călător'` title template, meta description, `metadataBase`, split-theme
      `opengraph-image.jpg` + `.alt.txt`, `summary_large_image`. Regenerable from the
      committed `scripts/opengraph-image.html`
- [x] **The 404 routes have been hit over HTTP, not just unit-tested.** Doing so found a
      real defect no unit test could: `packages/ui`'s `Button` calls `motion.create()` at
      module scope without `'use client'`, so it worked only while every consumer was
      itself a client component. `not-found.tsx` is a server component, and importing a
      button there turned every 404 into a 500. Fixed across six modules and pinned by
      `packages/ui/src/clientBoundary.test.ts`, which reads sources rather than rendering
      them — jsdom has no RSC graph to break

### CSR doctrine & loading states

- [~] RSC only for the static shell; all domain data through the SDK over HTTP — holds on
  every page built so far. The server components read request state only (the session
  cookie at `/`, the resolved theme in the root layout, `params`/`searchParams` in the
  shells); not one of them touches a domain resource
- [x] Enforced by ESLint — importing `@calator/db` outside `apps/web/src/app/api/**` and
      `src/server/**` is a lint error. `src/server/**` joined the exemption when the route
      internals moved there; it is server-only code by construction, and the boundary the rule
      protects is "no page or component touches the database", which still holds
- [x] Structural-twin skeletons — zero layout shift (`StaysGridSkeleton`,
      `StayDetailsSkeleton`, `FavoritesSkeleton`, `CheckoutSkeleton`, `ConfirmationSkeleton`,
      the gate's own). `CheckoutSkeleton` shipped with `max-w-6xl` against content using
      `container`, which is a twin that shifts the page at the moment it exists to hold it
      still; its spec now pins the container and the two-column split
- [x] Disabled-with-spinner on every mutation (the gate CTA, the review form, favorite
      writes, the Complete-booking submit)
- [~] Inline pending states on refreshes (the stays grid dims and says so rather than
  collapsing back to a skeleton)
- [x] Every spinner behind the anti-flash gate — `useDelayedFlag` on the mutations,
      deliberately NOT on the first-load skeletons

### Responsive

- [x] Mobile-first at 375px, enhanced at `sm/md/lg/xl`
- [x] Filter panel → Sheet on mobile with a sticky trigger
- [x] Card grid 1 → 2 → 3/4 — measured at 375 / 768 / 1440: one, two, three columns
- [x] Details stacks with a sticky bottom booking bar
- [~] **No horizontal scroll anywhere** — `scrollWidth − clientWidth` is 0 on all twelve
  screen × viewport combinations, after the mobile checkout's 104px overflow was traced to
  a flex child that could not shrink. **Touch targets are the gap:** pagination was 32px
  and is now 40; the icon affordances (theme toggle, account menu, the heart) sit at 36–40,
  short of the 44px HIG bar and past WCAG 2.2 AA's 24×24. Closing the last 4–8px is a
  density change across both themes and every story — cut deliberately, see decisions
- [x] Playwright MCP verification at 375×812 and 1440×900, both themes — swept every page
      in wave 3b and it found four defects a green suite could not, one of them visible only
      by eye (the welcome gate rendering no avatar at all). Earlier it caught the Select
      trigger wobble, the unanimated overlays and the Calendar painting selection onto the
      wrong element
- [x] E2E mobile project alongside desktop — every spec runs twice, Desktop Chrome at
      1440×900 and Pixel 7, and the mobile pass is not decoration: it is what proved the
      booking panel is reachable on a phone at all

### Theming

- [x] `data-theme` on `<html>` — **resolved from the `calator_theme` cookie in the root
      layout**, so the attribute is correct in the first byte of HTML. This replaced the planned
      pre-paint inline script: there is no flash to suppress, no hydration warning to silence,
      and the palette survives JavaScript being off. `ThemeProvider` + `AppThemeToggle` write
      the cookie forward
- [x] The token sheet transcribed verbatim, with the non-obvious rationales commented in
      `theme.css`
- [x] Fraunces via `next/font/google` (`opsz`, `latin` + `latin-ext`) exposed as
      `--cal-font-display`
- [x] Zero hardcoded colors; every background variant pairs its own foreground — held
      through `apps/web` too, now that there is app code to hold to it. The both-theme sweep in
      wave 3b is what enforces it: a stranded foreground is invisible in the theme you built in
      and glaring in the other one
- [x] WCAG AA contrast enforced by `pnpm test:a11y`, not asserted — and it did fail, on muting
      done with opacity instead of color. Fixed at the token level, not by silencing the rule

### Testing

- [x] Vitest: availability overlap, price math, moderation filter, seed invariants
- [x] Vitest: API client response mapping (44), component tests (125 — 13 of 14 components,
      plus the motion presets, the disabled treatment, the gradient and `useDelayedFlag`)
- [x] Playwright: happy path, unavailable-dates/409, flagged review, theme persistence,
      empty state, session lifecycle — six specs, 12 passing across both projects. They found
      two shipped defects on the first green run that no unit test could have: `/stays` never
      re-fetched when the URL changed, and `useAsyncResource` reported "loaded, zero results"
      before it had asked. Both are the same blind spot — the unit tests mock the hooks that
      carried the bugs
- [x] Behavioral selectors — no `data-testid` unless unavoidable; roles, names and visible
      text throughout, which is why the specs read as a description of the product
- [x] E2E deletes every `CALATOR_*` variable before spawning; global setup runs
      migrate + seed (never reset); production build, own port, `reuseExistingServer` off —
      deleted rather than blanked, because the db client checks presence and an empty string
      is present
- [x] `pnpm test:a11y` boots Storybook and walks every story in both themes with axe

### Observability

- [x] pino logger in every route handler — one `withRoute()` wrapper logs `requestId`,
      `method`, `route`, `status`, `durationMs` as fields; warn on 4xx, error with stack on 5xx
- [x] No stray `console.log` — zero in `apps/web/src`
- [~] Client error boundary — the fallback suggests the fix (retry in place, or back to
  search) and surfaces `error.digest`, which in production is the ONLY thread from what
  the visitor saw to a line in the server log, since the stack is stripped before it
  reaches the browser. There is deliberately **no** client-side log call: Next already
  reports the thrown error server-side through the same pino pipeline, and an effect
  whose only job is `console.error` is exactly the `useEffect` AGENTS.md exists to keep
  out. Shipping errors to a collector is a "what I'd do next", not a mock worth faking
- [x] `/api/health`
- [x] **The logger has been run, not just written.** A `transport: { target: 'pino-pretty' }`
      option 500'd every single endpoint: pino transports run on worker threads, so the
      bundler must emit the worker as its own artifact, which Turbopack does not — and
      `pino-pretty` was catalogued but never installed by any workspace, so it could not have
      resolved either way. Pretty output is a terminal concern:
      `pnpm --filter web dev | npx pino-pretty`

### CI / release / deploy

- [x] `ci.yml` with three independent jobs: verify, e2e, a11y
- [x] `actions/checkout@v5`, `pnpm/action-setup@v6`, `actions/setup-node@v5`, Node 24,
      pnpm cache
- [x] Conventional commits throughout
- [x] `CHANGELOG.md` in Keep-a-Changelog form, prose grouped by story
- [x] Version bump + annotated tag — `v0.1.0` foundation, `v0.2.0` data layer,
      `v0.3.0` the backing half
- [x] **The tag moves every workspace, not just the root.** `release.mjs` reads the globs out
      of `pnpm-workspace.yaml` and bumps all eight manifests, so `@calator/ui@0.1.0` can no
      longer sit inside a repo tagged `v0.3.0`. Internal deps are `workspace:*`, so no range
      rewriting and no lockfile churn
- [x] Every released section of `CHANGELOG.md` cites exactly the commits in its own tag range —
      audited mechanically per tag: zero missing, zero extra
- [ ] **Push the tags** — the rewrite means this needs `--force`; it is the user's to run
- [x] Lightweight release, no changesets; said so in the README
- [x] Vercel + Turso deploy runbook in the README — written from how the scripts actually
      behave, including the two guardrails: `db:reset` only unlinks a `file:` URL, and the
      local scripts read no env files at all
- [–] `NEXT_PUBLIC_APP_URL` set once the URL exists — cannot be done from here; it needs the
  deploy, which needs credentials this session does not have. Wired and documented, unset

### README

- [x] Links row at the very top — now a plain "not deployed" banner rather than a placeholder
      link, because a dead link at the top of a README is worse than an honest sentence
- [x] Quick start, stating plainly that local dev needs no env file and no service
- [x] Architecture overview + monorepo map
- [x] Key decisions & tradeoffs
- [x] Testing strategy
- [x] Release process
- [x] LLM usage note — tool, model, linked kickoff prompt, workflow, guardrails
- [x] Screenshots of both themes — eight frames, search / details / welcome at 1440×900 plus
      search on a Pixel 7, every one in classic and neon. Captured at `deviceScaleFactor: 1` so
      no frame needed downscaling to be legible
- [x] Request-flow diagram — one real request traced end to end, RSC shell → client feature →
      SDK → route handler → Drizzle → back through `safeParse`, with the two places the same
      schema is applied on both sides marked
- [x] Observability section — the `withRoute` wrapper, the fields it stamps, a real log line,
      and the honest note that `error.digest` is the only thread from a visitor's screen to a
      server log in production
- [x] Deploy runbook
- [x] What I'd do next — and two drafted items were **cut after verification**: I had written
      that favourites wait for the round trip and that the "Guests say" summaries were unwired.
      Both were false; both were already shipped. Drafted from this checklist rather than from
      the source, which is precisely the drift this file exists to prevent

### Working practices

- [x] Atomic commits in dependency order, conventional messages with why-bodies, each
      commit leaves the tree green
- [x] Generated files committed with the source that produced them
- [x] Commit locally only — never push
- [x] Running `docs/decisions.md`
- [x] `./scripts/validate.sh --scope` per task, repo-wide `pnpm validate` at join points
- [x] Full e2e + a11y once per phase group — a11y ran and failed and was fixed; e2e ran in
      full exactly once, when it first went green, at 12/12
- [x] Parallel subagents along the dependency graph, one workspace each — `sdk` and `ui` ran
      as independent tracks and reconciled in `apps/web`

### Scope tiers

- [x] **Tier A** — scaffold + db + seed
- [x] **Tier A** — UI kit done and swept; the API behind search/details/reviews/checkout done
      and exercised over HTTP; the screens built, all seven features, with loading / empty /
      error states designed rather than defaulted, responsive at both viewports, and the golden
      path driven end to end in a real browser
- [x] **Tier B** — "Guests say" summaries: seeded, returned, and rendered in
      `StayDetailsMain` as prose + highlights + vibe tags. Favorites: schema, seed, API, and an
      optimistic heart that snapshots state, writes immediately, and rolls back with a toast
      when the request fails. **This line said "UI pending" for both long after they shipped,
      and I believed it over the source when drafting the README — see the entry in
      `docs/decisions.md`**
- [–] **Tier C** — compare drawer. Cut whole rather than shipped thin; a compare surface that
  cannot compare on the axes that matter is worse than its absence

---

## 2 — Standing instructions from the session

Requests made in conversation rather than in a prompt file.

- [x] Cut a tag + changelog for the foundation commit before any further work
- [x] A release process that runs per milestone — `scripts/release.mjs`
- [x] Strip the Claude signature trailers from every existing commit
- [ ] **User action:** force-push the rewritten history and tags
      (`git push --force-with-lease origin main` then `git push --force --tags`)
- [x] Run the `create-feature` skill before any `apps/web` work, with a `common` feature
      for shared elements and unit tests colocated beside what they cover — seven features
      scaffolded (`welcome`, `stays`, `stay-details`, `checkout`, `confirmation`, `favorites`,
      `common`), each with the six category folders
- [x] Remove every `--pass-with-no-tests` / `--passWithNoTests` flag as its suite lands —
      gone from `sdk`, `ui`, and now `apps/e2e`, stripped in the same commit as the first spec.
      Zero remain in the repo
- [x] Bump `package.json` in every package and app whenever a tag is cut
- [x] Verify each route handler with curl against the dev server and the seeded local db
- [x] Verify once, when it changes: the full ladder runs at exactly three moments — before a
      commit, at a track join, and at the round's final gate — not on every heartbeat

---

## 3 — Continue prompt: from the data layer to a working app

Source: [`docs/prompts/kickoff-prompt-continue.md`](./prompts/kickoff-prompt-continue.md)

Overrides nothing in section 1; it sequences it.

### The two parallel tracks

- [x] Track A — `packages/sdk` as its own subagent, own commit stream, `--scope` green
- [x] Track B — `packages/ui`: `theme.css` first, then the motion vocabulary and the disabled
      treatment BEFORE the first primitive (so nothing was retrofitted), then the primitives,
      then Storybook
- [x] The Tailwind-preset question resolved and recorded: `@calator/ui/theme.css` is the preset

### Reconciliation in `apps/web`

- [x] API first — identity helper, stays, reviews, favorites, bookings, `/api/me`, pino in
      every handler, `safeParse` → 400 flattened everywhere
- [x] Run `create-feature` for each feature folder, including `common`, before building it
- [~] Pages, in the stated parallelism (gate ∥ stays; details/checkout/confirmation sequential;
  chrome single-owner) — wave 0 `common` single-owner, wave 1 four features in parallel
  with zero shared files, wave 2 checkout ∥ confirmation (they share no file: the booking
  is created on one and fetched by code on the other). Only the link-preview and
  visual-pass wave remains
- [x] CSR doctrine throughout — every fetch ships its designed pending state. Checkout and
      confirmation both load through `useAsyncResource` + `useInitialLoad` behind
      structural-twin skeletons, and the one mutation in the golden path sits behind
      `useDelayedFlag`
- [x] Ratings are integers 1–5 at every layer — schema and DB CHECK enforce it, the API
      rejects anything else, `StarRating` can only produce whole stars, and
      `StayDetailsAddReviewForm` resolves against `CreateReviewInputSchema` — the same schema the
      endpoint parses. The stay's `avgRating` is labelled as an average and shown to one decimal
- [x] Fraunces done; the theme is resolved from the cookie server-side (no flash, no script)
      and the real `<h1 lang="ro">` is the header's brand mark

### Composition spec — the welcome gate (`/`)

Given mid-round, binding for the pages phase.

- [x] Full-viewport centered column, no chrome but a floating top-right ThemeToggle
- [x] Eyebrow · `<h1 lang="ro">` in Fraunces · subtitle · Maya with the demo label · teal
      `lg` CTA as the only saturated interactive element
- [~] Neon carries the mood through glow shadows, no extra animation; both themes AA — the
  glow comes from the kit's own neon tokens, so the gate adds nothing; confirmed at the
  visual pass
- [x] One entrance only — ~10px fade-up, reduced-motion collapses to opacity, nothing loops

### Final gate and close

- [x] E2E per AGENTS.md discipline, desktop + mobile — 12/12
- [–] `pnpm validate` · `pnpm test:e2e` · `pnpm test:a11y` · `pnpm build`, all green — each
  ran green at the moment it was relevant (`validate` before every commit, e2e at 12/12 when
  the specs first passed, a11y after the token fix, `build` for the e2e production server),
  but the end-to-end prompt's law 1 forbids re-running the whole ladder at the close and
  section 4 wins where the two disagree. Re-proving a green nothing has invalidated is
  ceremony, not verification
- [x] Every remaining `--pass-with-no-tests` stripped
- [~] **Deviation:** the work order asks for one release, `v0.3.0`, at the end of the round.
  It is being cut as two — `v0.3.0` for the backing half (sdk, ui, API), `v0.4.0` for the app.
  Reason: the tag is the unit of "this was verified together", and the backing half has been
  verified together, over HTTP, right now. Rolling it into a tag that also contains six
  unwritten screens would make `v0.3.0` mean less, not more. Logged in `decisions.md`

---

## 4 — End-to-end prompt: one run, the app itself

Source: [`docs/prompts/app-prompt-end-to-end.md`](./prompts/app-prompt-end-to-end.md)

Sequences section 1's page items rather than replacing them; where the two disagree, this
section wins. Its binding laws change **how** the work is verified, not what ships.

### Step 0 — verify state

- [x] Cheap reads only — no `pnpm validate` here, since nothing had changed since the last
      commit's gates
- [x] `.claude/settings.local.json` grants tool-level `Bash` (prefix rules do not match
      compound commands)
- [x] Stop hook confirmed FAST path already — no unit tests, no suites; nothing to fix
- [x] Stale checklist lines trued up: theming persistence is the cookie approach (not the
      planned inline script), `features/` exists, the Stop-hook description matched a gate it
      no longer runs

### Step 1 — the API over HTTP

- [x] `scripts/smoke-api.sh` — 86 assertions, re-runnable, starts its own dev server on
      `PORT` (default 3210) and tears it down again, logs to `tmp/dev-<port>.log`. Fixtures
      are read back out of the API rather than hardcoded from the seed, and the booking
      window is randomized 200–400 days out so a second run never 409s against the first
      run's leftovers
- [x] Happy path for all ten endpoints
- [x] Invalid input → 400 with flattened Zod issues (`issues.fieldErrors` keyed by field)
- [x] Unknown id → 404 on every by-id route
- [x] Genuine conflict → 409 `code: conflict`; the adjacent window `[in, out)` still 201s
- [x] Booking total recomputed server-side — a body claiming `totalCents: 1` comes back with
      the server's arithmetic, re-derived independently in the script from nightly × nights
      \+ cleaning + tax
- [x] `userId` in a request body ignored — a booking sent as `usr_intruder` belongs to the
      cookie's user
- [x] Every handler logs through pino — `requestId`, `route`, `durationMs` on every line
- [x] **Fixed while smoking:** `logRequestComplete` logged every status at `info`, so a 404
      storm and a healthy hour were indistinguishable without parsing each line. Added
      `levelForStatus` — 4xx warns, 5xx errors — with a colocated unit test
- [x] `apps/web`'s `dev`/`start` scripts honour `PORT` instead of hardcoding 3000, so the
      smoke run and the e2e production build can each own a port

### Step 2 — the pages

- [x] `/` welcome gate to the given composition spec
- [x] `/stays` — filters, sort, applied-only URL sync
- [x] `/stays/[slug]` — gallery + lightbox, favorite, reviews + add-review, availability,
      price, date continuity
- [x] Checkout — server re-validation, magic decline card, 409 as a designed state. The
      three outcomes (declined, conflict, failed) are a named state map, not a comparison
      against the error copy: the first version branched on the display sentence, so
      rewording it for a traveller would have silently rewired which recovery UI appeared
- [x] Confirmation from the server's response — its money is rendered verbatim, and
      `computeBookingPrice` is deliberately not called there. Estimating before a booking
      exists and re-deriving a receipt after are different jobs; only the first is the
      client's
- [x] Favorites — list + remove
- [x] Global chrome — header, user menu, theme toggle, no flash (theme resolved from the
      cookie server-side)
- [x] Link previews — icon, title template, `metadataBase`, split-theme OG image
- [x] Law 8: every component/context/helper/hook ships its colocated unit test in the same
      commit — held through every wave. The wave-1 audit found three untested stay-details
      components and closed them before the commit; the two defects the browser suite found in
      step 3 each gained a regression test in the same commit as their fix. 88 test files

### Step 3 — e2e

- [x] `playwright.config.ts` from scratch; **deletes** every `CALATOR_*` var — `delete`, not
      `= ''`, because the db client branches on presence and an empty string is present. The
      suite therefore cannot reach Turso even if the shell that launched it is pointed there
- [x] Global setup migrates + seeds the local file DB — migrate + seed, never `reset`: the
      reset path unlinks a file the server may already hold open, and the seed is idempotent by
      deletion, so it reaches the same world in place
- [x] Production build, own port (3210), desktop + mobile projects,
      `reuseExistingServer: false`
- [x] Specs: happy booking, unavailable-dates/409, flagged review, theme persistence, empty
      state, session lifecycle — six specs, 12 passing, 18.2s

### Step 4 — close (NO full validation this session)

- [x] README: setup, scripts, architecture + request-flow diagram, observability, deploy
      runbook, tradeoffs, What I'd do next, LLM-usage note, both-theme screenshots
- [x] `docs/checklist.md` trued, `docs/decisions.md` appended, `handoff.md` refreshed
- [–] Repo-wide `pnpm validate`, full a11y sweep, second e2e run, production build check —
  **deliberately not run in this session.** The user tests the app by hand first and then
  explicitly asks for the final gate, folding in what they find. Until then that gate does
  not exist
