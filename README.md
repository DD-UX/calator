> 🔗 **Live app:** _TODO — pre-submission blocker_ · 📚 **Storybook:** _TODO — pre-submission blocker_

# Călător

Boutique stays, **classic by day, neon by night**.

A small but complete travel-booking flow — discover → details → reviews → checkout →
confirmed booking — built as a Turborepo monorepo with a Next.js 16 App Router frontend
and its own API.

> Călător — "traveler" in Romanian, a nod to Lateral's roots.

_Screenshots of both themes: TODO (Phase — UI kit)._

---

## Quick start

Local development needs **no env file and no external service**. The database is a
single local file, created and seeded by `pnpm db:setup`. Turso appears only in the deploy
runbook.

```bash
nvm use            # Node 24 (pinned in .nvmrc)
corepack enable    # pnpm, pinned in package.json#packageManager
pnpm install
pnpm db:setup      # migrate + seed the local file DB
pnpm dev           # http://localhost:3000
```

> It is `db:setup` rather than `setup` because `pnpm setup` is a built-in pnpm command
> that edits your shell profile, and built-ins win over package scripts.

### Commands

```bash
pnpm dev                     # Next dev server (Turbopack)
pnpm build                   # production bundles
pnpm validate                # format check + typecheck + lint + unit tests
./scripts/validate.sh --scope packages/ui   # the same gate, one workspace

pnpm test                    # unit (Vitest)
pnpm test:e2e                # Playwright, desktop + mobile, freshly seeded local DB
pnpm test:a11y               # axe over every story × both themes

pnpm format                  # Prettier (sorted imports + sorted Tailwind classes)
pnpm lint                    # ESLint
pnpm typecheck               # tsc --noEmit

pnpm db:setup                # migrate + seed, the one command a fresh clone needs
pnpm db:generate             # drizzle-kit: diff schema → new migration
pnpm db:migrate / db:seed    # local file DB — these read NO env files
pnpm db:reset                # delete the local file, migrate, seed (refuses a remote URL)
pnpm db:studio               # inspect data
pnpm db:migrate:remote       # Turso — refuses to run unless CALATOR_DB_URL is set
pnpm db:seed:remote          # ditto; both take their credentials from the environment

pnpm release:dry             # preview the next version and its changelog section
pnpm release -- --title "…"  # cut the milestone: changelog, version bump, tag
```

---

## Architecture

```
config ──→ schemas ──→ db  ──┐
   │           └────→ sdk ──┤→ apps/web
   └────→ ui ───────────────┘
```

| Workspace          | Role                                                               |
| ------------------ | ------------------------------------------------------------------ |
| `apps/web`         | Next.js 16 App Router — pages, route handlers, features            |
| `apps/e2e`         | Playwright suite; reaches the app over HTTP, never through the SDK |
| `packages/schemas` | Zod schemas — the single source of truth for every shape           |
| `packages/db`      | Drizzle over libSQL; the only code that talks to the database      |
| `packages/sdk`     | The typed API client; the only place the frontend calls `fetch`    |
| `packages/ui`      | Design system — tokens, primitives, motion presets, Storybook      |
| `packages/config`  | Shared TypeScript, ESLint, Prettier and Tailwind configuration     |

**Request flow.** _TODO: diagram once the first feature lands._

The app is **client-rendered by design**: React Server Components render the static
shell, and every piece of domain data arrives through `@calator/sdk` calling `/api/*`.
That boundary is enforced by ESLint, not by convention — importing `@calator/db` outside
`apps/web/src/app/api/**` is a lint error.

---

## Key decisions & tradeoffs

The full log, including rejected alternatives, lives in
[`docs/decisions.md`](docs/decisions.md). Headlines:

- **Next route handlers as the backend** — one deployable, one type system, no CORS.
- **libSQL / Turso** — the driver is pure JS, so there is no native module to compile and
  no postinstall script to trust; the same code runs against a local file and a hosted
  database.
- **No auth, demo identity** — a cookie-scoped user, attached server-side only. Real auth
  is scope, not insight.
- **Mocked payments**, framed as mocks in the UI.
- **URL-state search** — filters live in the query string, so every result set is
  shareable and the back button behaves.

---

## Testing

| Tier | Tool       | Scope                                                  |
| ---- | ---------- | ------------------------------------------------------ |
| Unit | Vitest     | Pure logic: pricing, availability, date maths, schemas |
| E2E  | Playwright | Happy paths in a desktop **and** a mobile project      |
| A11y | axe        | Every story × both themes; non-zero exit on violation  |

---

## Observability

_TODO — structured logging (pino) lands with the API._

---

## Release & deploy

Commits are [Conventional Commits](https://www.conventionalcommits.org). Versions mark
**milestones, not pushes** — a phase lands, the gate is green, and `pnpm release` reads
the commits since the last tag, writes the [`CHANGELOG.md`](./CHANGELOG.md) section,
bumps the version and cuts an annotated tag. `scripts/release.mjs` is ~200 lines and
never pushes; see [decisions](./docs/decisions.md#releases) for why not `semantic-release`.

CI runs three independent jobs so one push reports everything that is wrong: `verify`
(format → typecheck → lint → unit → build), `e2e`, and `a11y`.

_TODO — Vercel + Turso deploy runbook._

---

## What I'd do next

_TODO — kept honest as scope decisions get made, never back-filled at the end._

---

## LLM usage

Built with **Claude Code** (Opus). The kickoff specification is committed at
[`docs/prompts/kickoff-prompt.md`](docs/prompts/kickoff-prompt.md), and the standing
rules the agent works under are in [`AGENTS.md`](AGENTS.md).

**Workflow:** spec-first prompt → tiered execution (must-ship before nice-to-have) →
Playwright MCP visual verification at 375×812 and 1440×900 in both themes → human review
of every diff.

**Guardrails:** typed contracts end to end (Zod schemas shared by the API, the SDK and
the forms), deterministic seeds, tests as acceptance criteria, a validation gate on every
turn, permission ask-gates on anything expensive to undo, and no secrets in prompts or
commits.
