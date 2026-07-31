# Continue — from the data layer to a working app

State check first, then build. `docs/checklist.md` says v0.2.0: config, schemas, and db are done and verified; `sdk`, `ui`, and `apps/web` are not started. Verify that's still true (`git log --oneline -5`, `pnpm validate`), update the checklist if reality moved, then proceed.

**Autonomy for this session:** do NOT stop to show me plans — write each phase plan to `docs/decisions.md`, sanity-check it against AGENTS.md yourself, and proceed. Make judgment calls the same way (decide, log, continue). The only reasons to stop: something needs my credentials, something wants a push, or the session degrades — in which case refresh `handoff.md` and end with a report. Otherwise run until the app reconciles and the final gate passes.

## Phase: the two parallel tracks (per the dependency graph)

Launch BOTH as parallel subagents now — one workspace each, own commit stream, never editing outside it, finishing with `./scripts/validate.sh --scope <workspace>` green:

**Track A — `packages/sdk`** (schemas are done; nothing blocks this):
typed API client per AGENTS.md — the only client-side `fetch`, relative `/api` base, every response `safeParse`d into `Model`s, typed `ApiError` with flattened issues, response-mapping unit tests. Remove its `--pass-with-no-tests` flag as the suite lands.

**Track B — `packages/ui`** (independent of domain; the bigger track):

1. `theme.css` — transcribe the token sheet from the kickoff prompt verbatim, both themes, non-obvious rationales as comments; this also resolves the Tailwind-preset question (`@calator/ui/theme.css` is the preset, note it in `decisions.md` and the checklist).
2. Motion vocabulary (`pressVariants.ts`: one spring, `PRESS`/`TAP`/`NO_PRESS`, `usePressPreset`/`useTapPreset` collapsing under `useReducedMotion`) + `useDelayedFlag` + the shared disabled treatment — these exist BEFORE the first primitive so nothing is retrofitted.
3. Primitives via the shadcn MCP, restyled to tokens and made Motion-compliant as they are vendored: Button, Card, Input, Select, Dialog, Sheet, Badge, Skeleton, Calendar, Toast, StarRating, ThemeToggle, FlexItem (spec in AGENTS.md), plus the local gradient image-fallback component the seed's picsum URLs need offline.
4. Storybook: colocated stories, global theme toolbar, hover/press/disabled + reduced-motion variants, wired into `pnpm dev` on :6006 and into `pnpm test:a11y` (axe over every story, both themes — remove its pass-with-no-tests as it goes live).

## Phase: reconciliation in `apps/web` (starts only when both tracks are green + repo-wide `pnpm validate` passes)

1. Run the `create-feature` skill for each feature folder before building it, including a `common` feature for shared elements; unit tests colocated.
2. **API first** (route handlers, one commit stream): identity helper (cookie → `getCurrentUser()`, fallback `DEMO_USER_ID`, never from the body) → stays list/detail/availability → reviews (moderation, 201/202) → favorites (addressed writes) → bookings (server-side re-validation, 409) → `/api/me` → pino logger in every handler. Input `safeParse` → 400 flattened, everywhere.
3. **Pages next**, features in parallel subagents ONLY where they share no files (welcome gate ∥ stays search; details/checkout/confirmation sequential after stays; header/providers/layout single-owner): the gate, `/stays` with applied-state URL sync, `/stays/[slug]` with date continuity from the search URL, checkout with the magic decline card, confirmation, favorites, global chrome, link previews (icon, title template, `metadataBase`, split-theme `opengraph-image.jpg`).
4. **CSR doctrine throughout:** every fetch has its designed pending state (structural-twin skeletons, `useDelayedFlag` spinners on mutations, inline pending on refreshes) — a fetch without one is a bug, not a TODO.
5. **Ratings are integers 1–5, at every layer, no exceptions:** the schema (`z.number().int().min(1).max(5)`) and the DB CHECK constraint already enforce it — the UI must agree: the StarRating input can only produce whole stars (1–5, no halves, no zero), the review form validates the same schema the endpoint parses, and the API rejects anything else with a 400. The one deliberate carve-out: a stay's `avg_rating` is an AGGREGATE — decimal by nature, displayed with one decimal and labelled as an average (e.g. "4.3 avg · 14 reviews") so it can never be mistaken for an individual rating. Do not "normalize" aggregates to integers, and do not let decimals leak into individual ratings.
6. Fraunces via `next/font/google` (`opsz`, `latin` + `latin-ext`) → `--cal-font-display`; `data-theme` no-flash script; `<h1 lang="ro">`.

## Composition spec — the welcome gate (`/`)

Given mid-round; binding for the pages phase above.

- Full-viewport centered column on `--cal-surface-page`; NO app header/footer chrome — the gate is the threshold, not the house. Only the ThemeToggle floats top-right, so the twin identity is discoverable from the very first screen.
- Stack, top to bottom, generous vertical rhythm:
  1. **Eyebrow** — the tagline as metadata style: uppercase, tracking-wide, `text-xs/sm`, `--cal-ink-muted`: `CLASSIC BY DAY · NEON BY NIGHT`.
  2. **Headline** — `<h1 lang="ro">` in Fraunces, `text-5xl` (`6xl` at `lg:`), `--cal-ink`, tight leading. The wordmark IS the hero; the `ă` must render perfectly.
  3. **Subtitle** — one sentence, `--cal-ink-muted`, `max-w-prose`: what this is and that checkout really works (e.g. "Twenty-four stays across six cities, with real availability and a checkout that can tell you your dates just went.").
  4. **Maya** — avatar `size-16`, `ring-2` in `--cal-gold`, her name plus "Demo account · no sign-in required" in quiet metadata style beneath.
  5. **CTA** — Button `lg`, teal, `PRESS` preset: "Continue as Maya Santos". The only saturated interactive element on the screen.
- **Neon:** same composition; the glow shadows carry the mood — no extra animation. Both themes AA; verify with the visual pass at both viewports before calling it done.
- **Motion:** one entrance only — the stack fades up ~10px once on load; reduced-motion → opacity only. Nothing loops.

## Final gate (once, at the end)

E2E per AGENTS.md discipline (config deletes `CALATOR_*` vars; global setup migrates + seeds; production build, own port): happy path, unavailable-dates/409, flagged review, theme persistence, empty state, session lifecycle — desktop + mobile projects. Then the full ladder: `pnpm validate`, `pnpm test:e2e`, `pnpm test:a11y`, `pnpm build`, all green; strip every remaining `--pass-with-no-tests`.

## Close the session

Update `docs/checklist.md` honestly (`[x]`/`[~]`/`[ ]`/`[–]`), append `docs/decisions.md`, update the README (screenshots of both themes via Playwright MCP — `.jpg`, ≤2000px — request-flow diagram, observability section, deploy runbook, What I'd do next), run `scripts/release.mjs` for **v0.3.0**, commit — never push — and refresh `handoff.md`. Report: what shipped per track, what's `[~]` and why, and the exact commands I run on return.
