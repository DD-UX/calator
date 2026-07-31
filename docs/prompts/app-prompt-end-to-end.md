# Călător — one run, end to end

Read `AGENTS.md` first; it is law. This prompt tells you what to build and in what order. Where they conflict, AGENTS.md wins.

## Autonomy contract

Run to completion. Do NOT stop to show me plans — write each phase plan to `docs/decisions.md`, sanity-check it against AGENTS.md yourself, and proceed. Make judgment calls the same way: decide, log, continue. The ONLY reasons to stop: something needs my credentials, something wants a `git push` (never push — I push), or the session degrades — in which case refresh `handoff.md` and end with a report. Everything else is yours.

## Binding laws for this run (learned the hard way — non-negotiable)

1. **Verify once, when it changes — agility is the goal.** Always run the smallest check that proves the change (`--filter`, single spec, single story); the full ladder (`pnpm validate`, suites, build) does NOT run in this session at all — I run the app by hand first, then explicitly ask for the final gate in a later message. Never re-run an unfiltered suite because a tweak landed. A full a11y or e2e sweep per edit is a bug in your process, not diligence. When choosing between a heavier check and forward progress, choose progress and let my requested gate catch stragglers.
2. **No foreground servers or watch modes, ever.** Anything long-running goes to background with logs, `--yes` on every interactive CLI, `timeout` around anything that could hang. If a tool auto-starts a dev server, kill it before continuing.
3. **Screenshots:** `.jpg`, ≤2000px on the long edge (`sips -Z 1568` or capture at `deviceScaleFactor: 1`), never `fullPage` on tall pages. One oversized screenshot bricks the session.
4. **Never rewrite history.** No rebase, no amend of pushed/tagged commits, no force ops. Mistakes get logged in `docs/decisions.md` and fixed forward.
5. **Docs and code never drift.** Update `docs/checklist.md` (`[x]`/`[~]`/`[ ]`/`[–]`) as each item lands, not in a batch at the end. The checklist is what I read instead of the code.
6. **Atomic commits**, one workspace per commit stream, every committed file passes `prettier --check`.
7. **Parallel subagents only where they share zero files.** One subagent = one workspace/feature = one commit stream, finishing with `./scripts/validate.sh --scope <target>` green. Shared files (layout, providers, header) are single-owner and sequential.
8. **Every component, context, helper, and hook ships with its own colocated unit test** — written in the same commit as the code, no exceptions and no "tests later" TODOs. This does not bend law 1: run only the new/affected test file(s) as you go (single-file vitest run), never the whole suite. Existing code you touch that lacks a test gains one in the same commit.

## Stopper-proofing (do this before anything else)

A pause waiting for me is a failure mode of this run. Eliminate every known cause up front:

- Confirm `.claude/settings.local.json` grants tool-level `"Bash"` allow (prefix rules don't match compound commands and cause a prompt storm). If the session was started before that file existed, tell me to restart the session NOW — that's the one legitimate early stop.
- Never ask a question you can answer by reading the repo, AGENTS.md, or this prompt. If genuinely ambiguous: pick the option most consistent with the assessment brief, log the call in `docs/decisions.md`, continue.
- Subagents inherit this contract. Give every subagent its scope, its validate command, and the instruction to decide-log-continue — never to surface questions upward.
- If a step fails repeatedly (3 attempts), don't stall: mark it `[~]` in the checklist with the failure noted, log it in `decisions.md`, and move to the next independent step. Circle back at the final gate. A finished app with two `[~]` beats a perfect step 2 and no pages.
- Nothing in this run needs credentials, network accounts, or a push. If you think something does, you've drifted — re-read the local-first rule (the `file:` DB needs zero env) and route around it.

## Step 0 — trust nothing, verify state (~10 min)

Cheap reads only — `git log --oneline -10`, `git tag`, `git status`, read `docs/checklist.md`. Do NOT run `pnpm validate` here: nothing has changed yet, so it can only tell you what the last commit's gates already proved. The full ladder does not run in this session at all — see step 4. Confirm against `docs/checklist.md`:

- config / schemas / db / sdk / ui done and tagged v0.1.0 + v0.2.0;
- the Stop hook runs the FAST path only (`turbo run typecheck lint --filter='...[HEAD]'` + `prettier --check --cache` on changed files — NO unit tests, NO suites). If it still runs anything heavier, fix it now and commit `chore(harness): verify at boundaries, not per heartbeat`;
- checklist has no stale lines (theming persistence = cookie approach, `features/` existence, any atomicity notes). True it up if reality moved.

## Step 1 — the API actually works over HTTP

The 10 route handlers exist but have never been hit. Don't build for this — start the dev server in the background (own port, logs to a file; production builds are for e2e only) and run a curl matrix; save it as `scripts/smoke-api.sh` so it's re-runnable:

- happy path for every endpoint (stays list/detail/availability, reviews GET/POST, favorites, bookings, `/api/me`);
- invalid input → **400 with flattened Zod issues**;
- unknown id → **404**;
- a genuine conflict booking → **409**;
- booking total is **recomputed server-side** (send a wrong total, assert the server's number wins);
- `userId` in a request body is **ignored** (identity comes from the cookie via `getCurrentUser()`, fallback `DEMO_USER_ID`);
- every handler logs through pino.

Fix what fails, filtered-verify per fix, then commit.

## Step 2 — the pages (the app itself)

Run the `create-feature` skill for each feature folder before building it, including a `common` feature for shared elements. Law 8 applies to everything that lands here: each component, context, helper, and hook gets its colocated unit test in the same commit, verified by running just that test file. Parallelize per law 7: welcome gate ∥ stays search; details → checkout → confirmation sequential after stays; header/providers/layout single-owner.

**CSR doctrine throughout:** this app is client-side rendered by design — the network tab showing SDK calls to `/api` is a grading surface. Every fetch has its designed pending state: structural-twin skeletons for loads, `useDelayedFlag` spinners (~120/320ms) on mutations, inline pending on refreshes. A fetch without a designed pending state is a bug, not a TODO. All domain data flows through `@calator/sdk` — no raw `fetch` in components.

**Ratings are integers 1–5 at every layer.** StarRating input produces whole stars only (1–5, no halves, no zero); form validates the same schema the endpoint parses; API 400s anything else. The one carve-out: a stay's `avg_rating` is an aggregate — decimal by nature, shown with one decimal and labelled as an average ("4.3 avg · 14 reviews"). Never normalize aggregates to integers; never let decimals leak into individual ratings.

**The screens:**

1. **`/` — the welcome gate.** Full-viewport centered column on `--cal-surface-page`, no app chrome, ThemeToggle top-right. Composition top-to-bottom: uppercase eyebrow tagline in ink-muted → `<h1 lang="ro">` "Călător" in Fraunces at text-5xl → one subtitle line → Maya's avatar at size-16 with a ring-2 gold ring + "Demo account · no sign-in required" → large teal CTA with the PRESS preset. One fade-up entrance for the whole column; reduced-motion collapses it to opacity. Entering sets the session cookie and lands on `/stays`.
2. **`/stays`** — search/browse with filters and sorting. URL sync reflects **applied** state only (never every keystroke); back/forward and shareable URLs restore the applied search.
3. **`/stays/[slug]`** — details, gallery with lightbox carousel, heart favorite, reviews list + add-review (integer stars in, moderation states honored), availability + price; date continuity from the search URL into the booking widget.
4. **Checkout** — server re-validates everything; the magic decline card exercises the failure path; 409 on genuinely unavailable dates surfaces as a designed error state, not a crash.
5. **Confirmation** — booking summary from the server's response.
6. **Favorites** — list + remove, addressed writes.
7. **Global chrome** — header with user menu (avatar, favorites, logout), theme toggle, `data-theme` persistence via the shipped cookie approach, no flash.
8. **Link previews** — icon, title template, `metadataBase`, split-theme `opengraph-image.jpg`.

Fraunces via `next/font/google` (`opsz`, `latin` + `latin-ext` — the `ă` matters) → `--cal-font-display`. Both themes verified on every screen. Responsive: desktop + mobile.

## Step 3 — e2e into the empty `apps/e2e`

Playwright config from scratch: config **deletes** every `CALATOR_*` env var (deletes — not blanks); global setup migrates + seeds the local file DB; tests run against a production build on its own port; desktop + mobile projects. Specs: happy booking path, unavailable-dates/409, flagged review, theme persistence, empty state, session lifecycle. Suite runs in full exactly once — when it first passes. The second run belongs to the final gate I'll request after testing the app by hand.

## Step 4 — close (NO full validation)

Do NOT run the full ladder here. No repo-wide `pnpm validate`, no full a11y sweep, no second e2e run, no production build check. The run ends with the app working and me testing it by hand — I will come back and explicitly ask for the final gate (validate + e2e + a11y + build, strip the remaining `--pass-with-no-tests`) after my manual pass, folding in whatever I find. Until I say so, that gate does not exist.

The close:

- README: setup (local = zero accounts, zero env — `file:` DB is the default; Turso/Vercel is an explicit remote act), scripts, architecture notes + request-flow diagram, observability section, deploy runbook, tradeoffs, **What I'd do next**, LLM-usage note, screenshots of both themes (law 3 applies).
- `docs/checklist.md` trued completely; `docs/decisions.md` appended.
- Refresh `handoff.md`.

Final report, ≤15 lines: what shipped per step, anything `[~]` and why, the exact commands I run to see it (`pnpm i && pnpm db:setup && pnpm dev`), and what awaits my credentials (push, Vercel, Turso).
