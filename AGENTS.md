# AGENTS.md

Technical rulebook for working in **calator**. Read this before writing code.

**Naming:** the product's display name is **Călător** ("traveler" in Romanian) — used in
UI, `<title>`, README headings, and the brand mark (`<h1 lang="ro">`, rendered in a face
with Latin Extended-A coverage so the `ă` is real). The code slug is **`calator`** — ASCII
only — for the repo, `@calator/*` package scopes, URLs, and identifiers. Never put
diacritics in code identifiers; never strip them in rendered UI.

Product scope, tiers, and the running decision log live as working notes under `docs/`;
the README carries what a reader needs. This file is the _how_, and it is law.

## What this repo is

A Booking.com-like travel booking app built as a take-home: a Next.js 16 app whose route
handlers are the backend, libSQL via Drizzle (local file by default, Turso for the
deploy), in a pnpm/Turborepo monorepo with a two-theme design system (classic ↔ neon).
The golden path is sacred: **search stays → details + reviews → pick dates/guests →
checkout → confirmed booking**.

```
apps/web            Next.js 16 (App Router) — pages + route handlers (the backend)
apps/e2e            Playwright: the golden path and the guardrails, in a real browser
packages/schemas    Zod schemas — single source of truth for all models & API contracts
packages/sdk        Typed API client (fetch + safeParse) — the only client-side fetch
packages/db         Drizzle + libSQL: tables, migrations, deterministic seed
packages/ui         Design system: tokens + shadcn-based components + motion + Storybook
packages/config     Shared tsconfig / eslint / prettier / tailwind preset
```

Dependency direction is one-way and enforced by review:
`config → schemas → { db, sdk } → web`; `ui` is app-agnostic (no domain imports, data
via props) and is consumed by `web` only. A package never imports "upward". `apps/e2e`
sits outside the graph looking in: it imports `schemas` (to parse API responses with the
same contracts the app uses) and `db` (to seed), and reaches the app over HTTP like any
other client — deliberately NOT through the SDK, so a bug inside the SDK cannot make the
specs and the app agree with each other and both be wrong.

**The graph is also the build plan.** Workspaces without an edge between them are built
by parallel subagents; everything reconciles in `apps/web`. One subagent = one workspace
= one commit stream. A subagent never edits outside its workspace; what it needs from a
neighbor it takes through that package's exports, and when the export doesn't exist yet
it builds against the documented contract and flags the gap — it never reaches across.

## Operating mode

- **Be autonomous** for routine work (edits, install, build, test, lint); don't ask
  permission for safe commands. **Verify before declaring done** — run the relevant
  check, fix, re-run, report real status. "Relevant" is load-bearing: see the
  verification law below, and never re-run a check nothing invalidated.
- **Recoverable changes only.** No destructive git/fs commands without explicit ask.
- **Commits:** conventional prefix, body explains _why_, atomic, dependency order. One
  logical change per commit — never lump parallel agents' work into a shared commit.
  Generated files (lockfile, migration journals) are committed in the same change as
  the source that produced them. No co-author or AI-attribution lines — LLM usage is
  disclosed in the README, not in commit metadata.
- **Versions:** latest stable majors everywhere — runtime, framework, tooling,
  dependencies. An older major is acceptable only when a peer dependency forces it,
  logged in `docs/decisions.md` in one line.
- Docs and code never drift: a scope or tradeoff change lands in `docs/decisions.md` in
  the same commit, and in the README before the work is handed over.
- **Session hygiene:** at the end of any long working session — and IMMEDIATELY if the
  session degrades (repeated tool failures, an unrecoverable API error) — write/refresh
  `handoff.md` (gitignored) to current reality: state, verified facts, open questions,
  next steps. A clean handoff turns a dead session into a five-minute restart.

## Commands

```bash
pnpm db:setup                 # db migrate + deterministic seed (local file); run after `pnpm install`
                              # NOT `pnpm setup` — that is a built-in that rewrites your shell profile
pnpm dev                      # web (:3000) + storybook (:6006) via turbo
pnpm --filter web dev         # Next.js only
pnpm --filter ui storybook    # design system workbench
pnpm db:reset                 # delete local db file, migrate, re-seed (LOCAL ONLY — see db rules)
pnpm db:generate              # drizzle-kit: diff schema → new migration
pnpm db:migrate / db:seed     # local file, always — these read NO env files
pnpm db:migrate:remote / db:seed:remote   # Turso — export the vars first; refuses a file: URL
pnpm db:studio                # drizzle-kit studio — inspect data
pnpm format                   # prettier --write --cache (sorted imports + sorted TW classes)
pnpm validate                 # format check + typecheck + lint + unit tests (the Stop hook runs this)
./scripts/validate.sh --scope packages/ui   # the same gate, one workspace — what every subagent runs
pnpm test                     # unit (Vitest)
pnpm test:a11y                # axe over every story × both themes; non-zero exit on any violation
pnpm test:e2e                 # Playwright (desktop + mobile projects, fresh-seeded LOCAL db)
pnpm build                    # production bundles, zero errors
```

(Keep this section updated as scripts land — it is the contract for verification.)

## MCP servers (`.mcp.json` at repo root)

Four servers, each with a defined job — use them, don't work around them:

- **Playwright MCP** (`npx @playwright/mcp@latest`) — the visual verification loop.
  After building or changing any page/state, drive a real browser through it at 375×812
  and 1440×900 in BOTH themes before calling it done. Screenshots as `.jpg` (see
  screenshot rules).
- **Next.js DevTools MCP** (built into Next 16 — wire per the official guide) —
  debugging. Unified browser + server logs, automatic error stacks, active-route
  awareness. Reach for it FIRST when a route 500s or hydration warns.
- **shadcn MCP** (`npx shadcn@latest mcp`) — component vendoring. Add primitives into
  `packages/ui` through it, then restyle to `--cal-*` tokens and wire the motion presets.
- **Context7** — up-to-date library docs. Consult it before writing against fast-moving
  APIs (Next 16, Tailwind v4, Drizzle, `@libsql/client`) instead of trusting memory. If
  an API you "remember" fails oddly, check Context7 before retrying variations.

```json
{
  "mcpServers": {
    "playwright": { "command": "npx", "args": ["@playwright/mcp@latest"] },
    "shadcn": { "command": "npx", "args": ["shadcn@latest", "mcp"] },
    "context7": { "command": "npx", "args": ["-y", "@upstash/context7-mcp"] }
  }
}
```

---

## General rules of thumb (repo-wide)

### Formatting & linting

- **Prettier is the source of truth for layout** (config in `packages/config`), with two
  plugins in this order: `@ianvs/prettier-plugin-sort-imports` (node builtins → external
  → `@calator/*` → relative) and `prettier-plugin-tailwindcss` (**must be last**). Always
  `--cache`. Run `pnpm format` after editing; never hand-order imports or classes.
- **ESLint (flat config) is the source of truth for code quality**: typescript-eslint,
  react, react-hooks, jsx-a11y, @next/eslint-plugin-next. Always `--cache
--cache-location .eslintcache` (gitignored). Next 16 removed `next lint` — ESLint runs
  directly via `pnpm lint`.
- `pnpm validate` must pass before every commit — the Stop hook enforces it.
- Every file that lands in the repo passes `pnpm format:check` — prose and config
  included. Hand-wrapped markdown that fights Prettier is a red CI waiting to happen.

### Screenshots & visual artifacts

- **Throwaway screenshots are `.jpg`, never `.png`** (Playwright captures, theme
  compares): `type: 'jpeg'`. Committed reference frames under `docs/` may be anything.
- **HARD LIMIT: never Read an image with any dimension > 2000px.** The API rejects an
  entire request once a conversation holds many images and any one exceeds 2000px — and
  because history is immutable, every retry then fails identically and the session is
  unrecoverable. Rules:
  - Playwright captures: `deviceScaleFactor: 1`, viewport ≤ 1440×900, no
    `fullPage: true` on long pages (height blows the cap as easily as width).
  - macOS screenshots are Retina (2×) — a "1300px" window is 2600 real pixels.
    Downscale BEFORE reading: `sips -Z 1568 <src> --out tmp/<name>.jpg`. When in doubt:
    `sips -g pixelWidth -g pixelHeight <file>`.
  - If an oversized image ever gets read: STOP, refresh `handoff.md` while text-only
    turns still work, and report — do not burn retries.

### TypeScript

- Strict TS everywhere; explicit types at boundaries; no `any`, no cast-fighting.
- `interface` → object shapes/props/contracts callers extend. `type` → unions, aliases,
  derived/mapped types.
- **Entities are `Model`-suffixed** and derive from zod — never hand-written:

```ts
// ✅ DO — schema is the source, model is derived
export const StaySchema = z.object({ id: z.string(), nightlyPriceCents: z.number().int() /* … */ });
export type StayModel = z.infer<typeof StaySchema>;

// ❌ DON'T
interface Stay {
  id: string;
  nightlyPriceCents: number;
} // parallel truth, will drift
```

- **Reference entity props via indexed access**, never re-declare the primitive:
  `function getAvailability(stayId: StayModel['id'])`, not `(stayId: string)`.
- **Values first, types derived.** No hand-written unions that mirror a list:

```ts
// ✅ DO
export const REVIEW_STATUS = { published: 'published', flagged: 'flagged' } as const;
export const ReviewStatusSchema = z.enum(Object.values(REVIEW_STATUS));
export type ReviewStatusType = z.infer<typeof ReviewStatusSchema>;
```

- Non-entity types are `Type`-suffixed; component props are `XxxProps`. Key-based
  lookups use `Map`/`Record`, not `array.find` per lookup.

### Money & domain

- **Money is integer cents** everywhere — storage, transport, math. Format only at the
  render edge (`MoneyText`).
- **The server is the source of truth for availability and price.** `POST /api/bookings`
  re-validates availability and recomputes the total from the DB — client totals are
  display-only. Overlap → 409.
- Date ranges are half-open `[checkIn, checkOut)`; nights = checkOut − checkIn. One
  overlap helper in `packages/schemas` (pure), unit-tested at the edges.
- **Individual ratings are integers 1–5** — schema (`z.number().int().min(1).max(5)`)
  AND a DB CHECK constraint, because the star control can only produce whole stars.
  Aggregates (`avg_rating`) are decimal, display with one decimal, and are labelled as
  averages in the UI — an aggregate is not an individual rating; never "fix" one to
  match the other.

### Validation at boundaries (safeParse doctrine)

- **Every boundary crossing is `safeParse`d, never cast.**
  - Route handlers: `Schema.safeParse(await req.json())` → on failure respond
    `400 { error, issues: result.error.flatten() }`. Never `parse()` raw input.
  - SDK: `safeParse` every response body → on failure throw a typed `ApiError` with
    flattened issues. The SDK returns `Model`s — never raw JSON, never `as StayModel`.
  - Forms: react-hook-form + `zodResolver` with the **same schema the endpoint parses**.

### Components (React)

- Named `function` declarations; no arrow components; `default` export only for Next
  `page.tsx`/`layout.tsx`/`not-found.tsx` and Storybook meta.
- Props interface extends the element's props; destructure, spread `...props`, merge
  `className` last. Variant styling via lookup map, never ternary chains.
- `"use client"` only for state/effects/handlers.
- **`<h1>` is reserved for the brand** (`<h1 lang="ro">Călător</h1>`, one per page).
  Everything else starts at `<h2>` and steps down without skipping. The tag reflects
  document hierarchy; visual size is a token choice.
- **`children` → `PropsWithChildren` by default.** A required `children: ReactNode` is
  allowed only for never-storied `apps/web` wrappers that are meaningless without
  children — with a one-line comment saying it's deliberate.

### Files & naming

```
apps/web/src/features/<feature>/
  components/  PascalCase.tsx, feature-prefixed (StaysGrid, StaysFilterSheet)
  hooks/       useCamelCase.ts
  context/     PascalCase.context.tsx (BookingDraft.context.tsx)
  helpers/     kebab-case.helpers.ts
  constants/   kebab-case.constants.ts
  types/       kebab-case.types.ts
```

One category per file. Tests colocated: `Foo.tsx` + `Foo.test.tsx`. Shared,
feature-agnostic app components live in `features/common/` — there is no floating
`components/` folder at the app root.

**Hard rule — never repeat the feature name in a component's own name.** The prefix is
added once: `StayDetailsAmenities`, never `StayDetailsStayDetails`; the core piece is
`StayDetailsMain`/`Content`, named for the concern it owns.

### Imports & module graph

- **No barrels.** Import the concrete module (`@calator/schemas/stay`), never an
  aggregator `index.ts`. Packages expose an explicit `exports` map of subpaths.
- **No cyclic dependencies** at any level; the shared piece belongs in a third module.

### Dependencies

- Every dependency must earn its place. shadcn components are vendored via the CLI (you
  own the code); beyond that, prefer hand-built. Utilities you can write in 5 lines:
  write them. Latest stable majors, per the version policy.

---

## Per-package rules of thumb

### `packages/schemas` — the contract

- Everything that crosses a boundary has a schema here: entities, API inputs/outputs,
  query params, form payloads. `StaySchema`, `CreateBookingInputSchema`,
  `StaysQuerySchema`.
- Schemas mirror the DB: when a Drizzle enum/constraint changes, the `as const` value
  map here changes in the same commit (db imports the value maps — one source).
- Pure zod + derived constants + pure domain helpers. No React, no fetch, no Drizzle.

### `packages/sdk` — the typed client

- The only place the frontend calls `fetch`. Base URL relative (`/api`).
- Every response `safeParse`d (doctrine above); typed `ApiError` carries status + code +
  issues; consumers branch on it for 404/409/422 UI. No React in the SDK.

### `packages/db` — the database

- **Engine: libSQL** (`@libsql/client` + `drizzle-orm/libsql`) — pure JS, no native
  modules, no postinstall builds. **One driver, two worlds, chosen by environment, and
  the local world is the self-sufficient default:** with nothing set, the client opens
  `file:db/calator.db` (gitignored, with sidecars) — no account, no env file, no
  network. Dev, unit tests, and e2e run entirely on that file. With
  `CALATOR_DB_URL=libsql://…` + `CALATOR_DB_AUTH_TOKEN` (the Vercel Marketplace's
  injected `CALATOR_TURSO_DATABASE_URL`/`CALATOR_TURSO_AUTH_TOKEN` honoured as
  fallbacks), the same driver speaks to Turso — which exists solely for the Vercel
  deploy. All db access is async.
- **Environment boundary (hard rule):** NO script reads an env file — not the local ones,
  not the `:remote` ones. A `.env`/`.env.turso` in the repo is inert until it is exported
  (`set -a; source .env.turso; set +a`), so a file left behind cannot redirect a later
  run. What `:remote` adds is a refusal, not a loader: it exits non-zero when the resolved
  URL is still `file:`, which catches the export you forgot. (Wiring
  `node --env-file-if-exists=.env.turso` onto the two `:remote` scripts is the documented
  next step — until it lands, do not write docs that claim they load anything.) The
  reset script's delete branch keys off the URL scheme (`file:` only) — a remote target
  can never be "reset" by unlinking anything; against a remote it degrades to migrate +
  seed, and the seed is idempotent by deletion.
- **Drizzle is the only DB access layer.** Tables in `src/schema.ts`; one exported
  `getDb()` (connection cached on the module — dev-server reloads must not leak
  handles); typed queries only; raw SQL only inside migrations. Foreign-key enforcement
  is switched on at connection (SQLite defaults it off, which would make every
  `references()` decorative).
- **Migrations via drizzle-kit, append-only, committed.** Never edit an applied
  migration. The `.db` file is never committed.
- **Deterministic seed:** seeded faker with a fixed `SEED_CONSTANT` — byte-identical
  data on every run (verify: two consecutive resets produce identical files). Seed data
  tells a story: **Maya Santos (`DEMO_USER_ID`), the demo actor**, plus ~12 review
  authors; ~24 stays across 6 cities; 2–4 blocked ranges each over the next 90 days;
  6–15 reviews per stay including a few flagged; pre-computed stay summaries. Seed
  invariants (denormalized counts equal the rows they summarize) are computed by one
  shared function and pinned by a unit test.
- Storage conventions: ISO `YYYY-MM-DD` date strings, half-open ranges, integer cents,
  enum columns CHECK-constrained to the `@calator/schemas` value maps.

### `packages/ui` — the design system

- **Tokens only.** Components consume `--cal-*` custom properties defined per theme on
  `[data-theme="classic"]` and `[data-theme="neon"]`. Zero hardcoded colors/sizes/radii.
  The authoritative token sheet lives in the kickoff spec and is transcribed into
  `theme.css` with its rationales as comments; token values are authored there and
  nowhere else.
- **The color grammar:** teal acts, gold informs, the heart loves, semantic colors
  judge — and nothing else gets to be colorful. **No red/rose/terracotta on ANY button
  variant except `destructive`** — a warm-red primary reads as an error control.
  `--cal-heart` is scoped to the favorite fill and nothing else; `--cal-gold` is
  decorative/informational (stars, prices), never interactive.
- **A variant that paints a background owns its foreground** — always pair them, or a
  nested `data-theme` scope flips the surface and strands the ink.
- Both themes pass WCAG AA — **enforced by `pnpm test:a11y`** (axe over every story in
  both themes, non-zero exit on violation), not asserted in comments.
- **Motion is a kit-wide vocabulary** (`src/components/motion/pressVariants.ts`): one
  spring (`{ type: 'spring', stiffness: 500, damping: 30 }`) behind `PRESS`
  (hover 1.02 / tap 0.94 — action primitives: Button, IconButton, the heart), `TAP`
  (tap 0.97 only — controls that own their hover language: tabs, menu rows, pills),
  `NO_PRESS` (`{}` — disabled controls have no press). Resolve via
  `usePressPreset(disabled)`/`useTapPreset(disabled)`, which also collapse to
  `NO_PRESS` under `useReducedMotion`. Scale/opacity/transform only; never animate
  layout properties. Interactive shadcn primitives render as `motion.*` elements with
  the preset spread on (`Omit` Motion's clashing handler prop names from native types).
- **Shared disabled treatment** (`src/lib/disabled.ts`): browsers still fire `:hover`
  on disabled elements, so every variant's hover must be overridden — one constant for
  native `:disabled` controls, one for `data-disabled` items, kept in lockstep by a
  unit test. A disabled control collapses to muted surface + ink and reacts to nothing.
- **`useDelayedFlag`** (`src/hooks/`): the anti-flash gate for spinners — ~120ms rising
  delay (sub-perceptual work shows nothing), ~320ms minimum visibility (nothing
  strobes). Mutations use it; first-load skeletons do NOT (structural placeholders are
  the anti-shift tool, the flag is the anti-strobe tool).
- One folder per component, colocated stories. **Every component ships stories**
  covering default/hover/focus-visible/disabled/loading, in both themes via the global
  toolbar, including motion states and a reduced-motion variant, clean under
  `test:a11y`. No stories → not done.
- **`FlexItem` — the layout workhorse.** Value-map driven, composed with `cn()`,
  consumer `className` merged last:

```tsx
export const FLEX_DIRECTION = { row: 'flex-row', col: 'flex-col' } as const;
export const FLEX_ALIGN = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
} as const;
export const FLEX_JUSTIFY = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  between: 'justify-between',
} as const;
export const FLEX_GAP = {
  none: 'gap-0',
  xs: 'gap-1',
  sm: 'gap-2',
  md: 'gap-4',
  lg: 'gap-6',
  xl: 'gap-8',
} as const;

export interface FlexItemProps extends PropsWithChildren, HTMLAttributes<HTMLDivElement> {
  direction?: keyof typeof FLEX_DIRECTION;
  align?: keyof typeof FLEX_ALIGN;
  justify?: keyof typeof FLEX_JUSTIFY;
  gap?: keyof typeof FLEX_GAP;
  wrap?: boolean;
  grow?: boolean;
}

export function FlexItem({
  direction = 'row',
  align,
  justify,
  gap,
  wrap,
  grow,
  className,
  ...props
}: FlexItemProps) {
  return (
    <div
      className={cn(
        'flex',
        FLEX_DIRECTION[direction],
        align && FLEX_ALIGN[align],
        justify && FLEX_JUSTIFY[justify],
        gap && FLEX_GAP[gap],
        wrap && 'flex-wrap',
        grow && 'flex-1',
        className,
      )}
      {...props}
    />
  );
}
```

Use `FlexItem` for all flex layout in `apps/web`; raw `flex` classes only inside
`packages/ui` primitives where the abstraction would be circular.

- All className composition goes through `cn()` (`clsx` + `tailwind-merge`, in
  `src/lib/cn.ts`) — no string concatenation, no conditional `+` chains. Repeated
  utility clusters (4+ classes, 3+ places) get extracted, not copy-pasted.
- No domain imports (no schemas/sdk) — presentational and app-agnostic.

### `apps/web` — the product

- **CSR by design.** RSC only for the static shell; ALL domain data crosses the wire
  through the SDK hitting `/api/*` — no page or component imports `@calator/db` (only
  route handlers do), no domain fetching in RSC. The network tab is a grading surface:
  keep the API consumption legible in it.
- **Loading states are mandatory micro-communication.** Every async surface speaks:
  structural-twin skeletons on first load (same dimensions and grid as the content —
  zero layout shift), disabled-with-spinner (via `useDelayedFlag`) on every mutation,
  inline pending on refreshes. A fetch with no designed pending state is a bug. Empty
  and error states (with retry, and a suggested fix where one exists) are part of every
  screen's definition of done.
- Route handlers: `safeParse` input → `@calator/db` → typed JSON satisfying the
  response schema; log via the shared logger (request id, duration, status). Next 16:
  `params`/`searchParams` are async — `await` them.
- **Identity (no auth by design):** the welcome gate sets the `calator_user` cookie; a
  single `getCurrentUser()` helper resolves it (fallback `DEMO_USER_ID`). **Mutations
  attach identity server-side only** — no `userId` in request bodies, ever. The
  simulation is framed honestly in the UI ("demo account"), never dressed up as auth.
- **Search state:** applied filter/sort/search state lives in the URL (typed via
  `StaysQuerySchema`) — shareable, back-button-safe. The filter panel may hold unsaved
  draft edits, but **only APPLIED state reaches the URL or travels anywhere**; stay
  cards carry the applied `checkIn`/`checkOut`/`guests` into details, the booking panel
  prefills from them, checkout receives them onward.
- Pages (`page.tsx`) **only import and compose** — see imperative-first rules.

---

## 🧠 Imperative-First React: Hook, Context & Side-Effect Architecture

### Core Philosophy: JavaScript Before React

React is JavaScript before it is React. Imperative programming gives you control over
when things happen and what you get back. React hooks like `useEffect` are support
mechanisms — powerful but risky as primary orchestrators. Always consider whether plain
imperative code solves the problem before reaching for reactive patterns.

**AI agents MUST audit their own generated code against these patterns before presenting
it as complete.** If the implementation relies on `useEffect` as the primary
orchestrator, introduces render-null bridge components, scatters related configuration
across files, or inlines helper functions inside hooks — refactor before delivery.

### ⚠️ `useEffect` Usage Guidelines

**`useEffect` is NOT the first choice for triggering side effects.** It is
fire-and-forget: no control over timing, no way to await results, and dependency-array
bugs cause double-fires or missed triggers.

Use it for: synchronizing with external systems (DOM, subscriptions, timers), reacting
to prop/state changes where the component itself is the consumer, cleanup, and the
single initial-load trigger of a screen. Do NOT use it for: chaining fetches off state
you just set, orchestrating async flows callable at the point of data availability, or
watching state just to call a function.

```tsx
// ❌ BAD — useEffect watching state to chain a fetch
useEffect(() => {
  if (stay) fetchAvailability(stay.id); // fire-and-forget, no control
}, [stay]);

// ✅ GOOD — one imperative flow at the exact moment data is available
const loadStay = async () => {
  const stay = await sdk.getStay(slug);
  const availability = await sdk.getAvailability(stay.id); // direct, awaited, ordered
  setStay(stay);
  setAvailability(availability);
};
```

### 🚫 No Render-Null Bridge Components

Never create components that exist solely to invoke a hook inside a context boundary.
If a hook needs multiple context ancestors, restructure the provider hierarchy so the
logic lives in a provider at the right level.

### 🔗 Consolidate Related Settings Into a Single Hook

When multiple consumers need the same related configuration (derived booleans, filtered
lists), one hook returns the unified API — single source of truth, composed booleans,
testable in one file.

### 📂 Pure Helpers Get Their Own File

No pure functions inside hook/context/component files. Extract to the feature's
`helpers/` — or to `packages/schemas` when the logic is domain truth shared with the
server.

### 🧹 Keep Page-Level Components Thin

`page.tsx` files only import and compose. Provider logic, conditional wrapping, and
fetch orchestration live in the feature's `context/` files.

### 🤖 AI Agent Self-Audit Checklist

- [ ] No `useEffect` as orchestrator (initial-load effect is the only sanctioned fetch)
- [ ] No render-null bridge components
- [ ] Settings consolidated into single hooks
- [ ] Pure helpers in `helpers/` files (or schemas for domain logic)
- [ ] Page components only import and compose
- [ ] Context providers own their logic
- [ ] No inline sub-components — extract as sibling files sharing the parent prefix;
      never nest `components/` inside `components/`

If any check fails, refactor before delivery.

---

## ✅ Validation & hooks — every agent verifies its own work

The repo carries Claude Code hooks so no agent can declare done with a broken tree. The
files are `scripts/validate.sh` and `.claude/settings.json` — read them rather than a
transcription here; a copied config is a config that drifts.

**`scripts/validate.sh`** (also `pnpm validate`) runs format check → typecheck → lint →
unit tests, **collecting failures rather than stopping at the first**, so one run tells
you everything wrong. Two flags:

- `--hook` — the **fast path**, not the full gate: Prettier over the files changed since
  HEAD, plus typecheck and lint over the packages those files live in and their
  dependents (`--filter='...[HEAD]'`). **No unit tests.** Reads the hook payload from
  stdin and exits `2` on failure (blocks the turn, feeds stderr back); a
  `stop_hook_active` guard prevents loops.
- `--scope <workspace-dir>` — the full gate narrowed to one workspace (turbo `--filter`
  for typecheck/test, paths for Prettier/ESLint, caches on). This is what makes parallel
  work possible: `--scope packages/ui` stays green while `apps/web` is mid-build.

### The verification law — verify once, when it changes

**A check that passed stays passed until a file it covers changes.** Re-running for
reassurance is waste, not diligence. Before running ANY check, name the file change that
invalidated the previous green — no answer, no run.

The full ladder (repo-wide `pnpm validate`, then the suites per the testing tiers below)
runs at exactly **three moments**:

1. **before a COMMIT**,
2. at a **track/wave JOIN**,
3. at the round's **FINAL gate**.

Between those moments: typecheck and lint of what you touched, plus the affected unit
file when logic changed. Nothing else, ever. This law outranks any older wording
elsewhere in this file.

**Hook layout, and why:** the `Stop` hook runs the FAST path, because a turn ends many
times inside one unit of work — a full gate there re-proves the same green on every
heartbeat and taxes the whole session for it. The hook's job is to catch the turn that
left the tree uncompilable, not to stand in for the commit gate. **There is deliberately
no `SubagentStop` hook**: a stop hook cannot know which workspace a subagent owned, so it
could only validate the whole repo — making parallel subagents fail each other's turns
on half-written code they don't own. Scope comes from the caller instead: every subagent
prompt ends with `./scripts/validate.sh --scope <its workspace>`, fixed until green.

`PostToolUse` on Edit/Write runs **Prettier (`--cache`) only** on the touched file —
sorted imports and Tailwind classes never need a human. ESLint deliberately does NOT run
per edit (flat-config startup per file is a real throughput tax); it runs, cached, at
every gate, and `pnpm lint:fix` exists when autofix is wanted. Nothing escapes: the same
rules gate every turn's end.

**Testing tiers — where each suite runs (and where it does NOT):**

- **Per turn (the `Stop` hook):** the fast path only — see the verification law.
- **Per task/commit:** scoped validate + a visual pass of the changed screen (Playwright
  MCP; both viewports, both themes, `.jpg`). Running the full e2e or a11y SUITES per
  task is a time sink and is not done; a targeted run of ONE component's stories or ONE
  spec file (`pnpm test:e2e -- specs/<one>.spec.ts`) is the tool for a risky change.
  The full browser suites run **exactly twice per track**: once when the track believes
  it is done, once at the round's final gate.
- **Join points (wave boundaries):** repo-wide `pnpm validate`.
- **Final gate (end of a phase group, before any release/report):** full
  `pnpm test:e2e` (both browser projects, fresh-seeded local DB) + `pnpm test:a11y`.
  One green run at the end proves what per-task runs would prove many times over.
- A task still isn't done if it knowingly breaks e2e — fix what you broke; the suites
  _verify_ at the gates rather than _police_ every commit.

**E2E environment discipline:** the suite ALWAYS runs against the local file DB. The
Playwright config **deletes** every `CALATOR_*` database variable before spawning
anything (deleted, not blanked — the client checks presence, and an empty string is
present). Global setup runs `db:migrate` + `db:seed`, NOT `db:reset` — never unlink a
file a running server holds open; the seed reaches the same world in place. Production
build, its own port, `reuseExistingServer` off.

**Permissions philosophy** (committed `.claude/settings.json`): frictionless for routine
work, a prompt only for what costs something to undo — `git push`/`gh` and the
destructive git family stay behind asks; `.env*` reads and `sudo` are denied. Everything
routine flows. Machine-specific latitude goes in `.claude/settings.local.json`
(gitignored), never in the committed file.

**Wrap-up consolidation:** when a round of work wraps, run `npx fallow` and triage every
reported duplication: **unify code that shares a concern** (would always change together,
for the same reason → extract to the proper home: schemas / ui / feature helpers);
**keep code that merely looks alike but serves different concerns** — forcing it into
one abstraction couples unrelated things, and the wrong abstraction costs more than the
copy. When in doubt, don't unify. Log every verdict in `docs/decisions.md`.

---

## Non-negotiables

- **No Booking.com assets** — no logos, copied copy, or scraped images. Călător has its
  own identity; picsum placeholders + the local gradient fallback only.
- The Romanian nod stays understated: one line in the README ("Călător — 'traveler' in
  Romanian, a nod to Lateral's roots"), nowhere else.
- No real integrations (payments, auth, email) — mocks framed as mocks in the UI.
- No floating-point money. No client-trusted prices. No client-side DB access. No
  `userId` from request bodies.
- No secrets in commits, prompts, or logs — credentials live in gitignored env files
  and platform dashboards, nowhere else.
- No scope creep past the tier list: cuts are documented in "What I'd do next", never
  silently skipped or silently half-shipped.
- Timebox honesty: when the box is hit, stop and document — an honest cut reads senior;
  a rushed feature reads junior.
