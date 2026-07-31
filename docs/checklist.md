# Checklist

Every requirement this repo has been given, and whether it is met.

One section per prompt, in the order the prompts arrived. A section is never edited once
its prompt is superseded — a later prompt that changes a requirement gets its own section
and a line here saying which item it overrides. The point is to be able to answer "was
this asked for, and did it ship?" without re-reading the prompts.

**Legend** — `[x]` done and verified · `[~]` partial, with what is missing named ·
`[ ]` not started · `[–]` deliberately cut, with the reason in
[`decisions.md`](./decisions.md)

**Status at v0.2.0:** foundation and data layer complete. Nothing renders yet.

---

## 1 — Kickoff prompt

Source: [`docs/prompts/kickoff-prompt.md`](./prompts/kickoff-prompt.md)

### Naming & framing

- [x] Display name **Călător** in README; ASCII slug `calator` for repo, `@calator/*`
      scopes, identifiers
- [x] The Romanian nod appears exactly once, in the README
- [ ] `<title>` and brand `<h1 lang="ro">` — lands with the app shell
- [ ] A face that renders `ă` correctly in both themes (Fraunces, `latin-ext`)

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
- [ ] Tailwind preset in `packages/config` — Tailwind v4 is CSS-first, so this will be
      `@calator/ui/theme.css`; decided when the token sheet lands
- [x] `.mcp.json` registering Playwright, Next DevTools, shadcn, Context7
- [x] `.env.example`, committed and commented
- [x] `.gitignore` covering db files, env files (except `.env.example`), `.eslintcache`,
      `tmp/`, Playwright artifacts
- [x] `AGENTS.md` at root, `CLAUDE.md` → `@AGENTS.md`
- [x] `.claude/settings.json` — permissions block + `Stop` hook (full gate) + `PostToolUse`
      Prettier; deliberately no `SubagentStop` hook

### Commands

- [x] `pnpm dev` · `pnpm build` · `pnpm lint` · `pnpm typecheck` · `pnpm format`
- [x] `pnpm validate` and `./scripts/validate.sh --scope <workspace>`
- [~] `pnpm setup` → **shipped as `pnpm db:setup`.** `setup` is a built-in pnpm command
  that rewrites your shell profile, and built-ins beat scripts. Deviation logged in
  `decisions.md`
- [x] `pnpm db:reset` — local file always, refuses a remote URL
- [x] `pnpm db:migrate:remote` / `pnpm db:seed:remote` — assert a remote target rather
      than aliasing the local one
- [~] `pnpm test` — wired; only `schemas` and `db` have suites so far
- [~] `pnpm test:e2e` — wired, no specs yet (`--pass-with-no-tests` still on)
- [~] `pnpm test:a11y` — wired, no Storybook to sweep yet
- [ ] `pnpm dev` also starting Storybook on :6006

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
- [ ] Local gradient image fallback component (offline) — belongs to `packages/ui`

### `packages/sdk`

- [ ] Typed API client; the only place the frontend calls `fetch`
- [ ] Every response `safeParse`d; `Model`s out, never raw JSON, never casts
- [ ] Typed `ApiError` with flattened issues
- [ ] Response-mapping unit tests

### `packages/ui`

- [ ] Tailwind v4 + the `--cal-*` token sheet on `[data-theme]`, classic + neon
- [ ] shadcn/ui primitives — Button, Card, Input, Select, Dialog, Sheet, Badge, Skeleton,
      Calendar, Toast, StarRating, ThemeToggle
- [ ] `FlexItem` — the typed flex-layout div from AGENTS.md
- [ ] Motion vocabulary: one spring behind `PRESS` / `TAP` / `NO_PRESS`, resolved through
      `usePressPreset` / `useTapPreset`, collapsing under `useReducedMotion`
- [ ] shadcn primitives made Motion-compliant as they are vendored
- [ ] `useDelayedFlag` anti-flash hook (~120ms rise, ~320ms floor)
- [x] `cn()` (clsx + tailwind-merge) lives here
- [ ] Storybook, colocated stories, both themes via a global toolbar, including
      hover/press/disabled and a reduced-motion variant
- [ ] App-agnostic — no domain imports
- [x] `motion` is a Phase 0 dependency, not a later add

### `apps/web` — API

- [x] `GET /api/health`
- [ ] `GET /api/stays` with the full query surface, availability filtering, paged envelope
- [ ] `GET /api/stays/[id]` + 404
- [ ] `GET /api/stays/[id]/availability`
- [ ] `GET /api/me`
- [ ] `GET` / `POST /api/stays/[id]/reviews` — moderation, 201 vs 202
- [ ] `GET /api/favorites`, `PUT` / `DELETE /api/favorites/[stayId]` (addressed writes)
- [ ] `POST /api/bookings` — server-side re-validation of availability and price, 409 on
      taken dates
- [ ] `GET /api/bookings/[code]`
- [ ] Identity resolved server-side from the `calator_user` cookie; never from the body
- [ ] Input `safeParse` → 400 with flattened issues, everywhere

### `apps/web` — pages

- [ ] `/` welcome gate — "Continue as Maya Santos", demo label, redirect when the cookie
      exists
- [ ] `/stays` — search, filters behind an explicit Apply, sort, responsive grid, URL-synced
      applied state, debounced text search
- [ ] `/stays/[slug]` — gallery, summary block, reviews + add-review form, availability
      calendar, live price breakdown, Book CTA, 404 on unknown slug, date continuity from
      the search URL
- [ ] `/checkout` — prefilled guest details, mocked payment, magic decline card
      `4000 0000 0000 0002`, 409 recovery UI
- [ ] `/confirmation/[code]` — survives refresh
- [ ] `/favorites` (Tier B)
- [ ] Global header — brand mark, heart with live count (the only favorites entry point),
      ThemeToggle, user chip
- [ ] Footer, error boundary, `not-found.tsx`
- [ ] Link previews — `icon.svg`, title template, meta description, `metadataBase`,
      split-theme `opengraph-image.jpg`, `summary_large_image`

### CSR doctrine & loading states

- [ ] RSC only for the static shell; all domain data through the SDK over HTTP
- [x] Enforced by ESLint — importing `@calator/db` outside `apps/web/src/app/api/**` is a
      lint error
- [ ] Structural-twin skeletons — zero layout shift
- [ ] Disabled-with-spinner on every mutation
- [ ] Inline pending states on refreshes
- [ ] Every spinner behind the anti-flash gate

### Responsive

- [ ] Mobile-first at 375px, enhanced at `sm/md/lg/xl`
- [ ] Filter panel → Sheet on mobile with a sticky trigger
- [ ] Card grid 1 → 2 → 3/4
- [ ] Details stacks with a sticky bottom booking bar
- [ ] Touch targets ≥ 44px, no horizontal scroll at any breakpoint
- [ ] Playwright MCP verification at 375×812 and 1440×900, both themes, per page
- [ ] E2E mobile project alongside desktop

### Theming

- [ ] `data-theme` on `<html>`, persisted, no-flash inline script
- [ ] The token sheet transcribed verbatim, with the non-obvious rationales commented in
      `theme.css`
- [ ] Fraunces via `next/font/google` (`opsz`, `latin` + `latin-ext`) exposed as
      `--cal-font-display`
- [ ] Zero hardcoded colors in app code; every background variant pairs its own foreground
- [ ] WCAG AA contrast enforced by `pnpm test:a11y`, not asserted

### Testing

- [x] Vitest: availability overlap, price math, moderation filter, seed invariants
- [ ] Vitest: API client response mapping, one or two component tests
- [ ] Playwright: happy path, unavailable-dates/409, flagged review, theme persistence,
      empty state, session lifecycle
- [ ] Behavioral selectors — no `data-testid` unless unavoidable
- [ ] E2E deletes every `CALATOR_*` variable before spawning; global setup runs
      migrate + seed (never reset); production build, own port, `reuseExistingServer` off
- [ ] `pnpm test:a11y` boots Storybook and walks every story in both themes with axe

### Observability

- [ ] pino logger in every route handler — request id, method, path, status, duration;
      warn on 4xx, error with stack on 5xx
- [ ] No stray `console.log`
- [ ] Client error boundary logs + a fallback that suggests the fix
- [x] `/api/health`

### CI / release / deploy

- [x] `ci.yml` with three independent jobs: verify, e2e, a11y
- [x] `actions/checkout@v5`, `pnpm/action-setup@v6`, `actions/setup-node@v5`, Node 24,
      pnpm cache
- [x] Conventional commits throughout
- [x] `CHANGELOG.md` in Keep-a-Changelog form, prose grouped by story
- [x] Version bump + annotated tag — `v0.1.0` foundation, `v0.2.0` data layer
- [ ] **Push the tags** — the rewrite means this needs `--force`; it is the user's to run
- [x] Lightweight release, no changesets; said so in the README
- [ ] Vercel + Turso deploy runbook in the README
- [ ] `NEXT_PUBLIC_APP_URL` set once the URL exists

### README

- [x] Links row at the very top, flagged as pre-submission blockers
- [x] Quick start, stating plainly that local dev needs no env file and no service
- [x] Architecture overview + monorepo map
- [x] Key decisions & tradeoffs
- [x] Testing strategy
- [x] Release process
- [x] LLM usage note — tool, model, linked kickoff prompt, workflow, guardrails
- [ ] Screenshots/gif of both themes
- [ ] Request-flow diagram
- [ ] Observability section (currently TODO)
- [ ] Deploy runbook
- [ ] What I'd do next

### Working practices

- [x] Atomic commits in dependency order, conventional messages with why-bodies, each
      commit leaves the tree green
- [x] Generated files committed with the source that produced them
- [x] Commit locally only — never push
- [x] Running `docs/decisions.md`
- [x] `./scripts/validate.sh --scope` per task, repo-wide `pnpm validate` at join points
- [ ] Full e2e + a11y once per phase group
- [ ] Parallel subagents along the dependency graph, one workspace each — the tracks split
      at `sdk` / `ui`, which is the next phase

### Scope tiers

- [x] **Tier A** — scaffold + db + seed
- [ ] **Tier A** — UI kit, search/browse, details + reviews, checkout + confirmation,
      loading/empty/error, responsive pass, a11y pass, tests + CI
- [~] **Tier B** — "Guests say" summaries: seed data done, UI pending. Favorites: schema
  and seed done, API and UI pending
- [ ] **Tier C** — compare drawer

---

## 2 — Standing instructions from the session

Requests made in conversation rather than in a prompt file.

- [x] Cut a tag + changelog for the foundation commit before any further work
- [x] A release process that runs per milestone — `scripts/release.mjs`
- [x] Strip the Claude signature trailers from every existing commit
- [ ] **User action:** force-push the rewritten history and tags
      (`git push --force-with-lease origin main` then `git push --force --tags`)
- [ ] Run the `create-feature` skill before any `apps/web` work, with a `common` feature
      for shared elements and unit tests colocated beside what they cover
- [ ] Remove every `--pass-with-no-tests` / `--passWithNoTests` flag as its suite lands
