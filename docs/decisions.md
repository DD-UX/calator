# Decisions

Every non-obvious choice, with the alternative that was rejected and why. Newest phase
last. This file exists so that "why is it like that?" has an answer that outlives the
session that decided it.

---

## Phase 0 — scaffold

### Version policy: latest stable majors, except where a peer forces otherwise

The policy is "latest stable major everywhere." Two dependencies could not honour it, and
both exceptions are load-bearing:

| Package        | Latest published | Pinned    | Why                                                                                                                           |
| -------------- | ---------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **typescript** | `7.0.2`          | `^6.0.3`  | `typescript-eslint@8` peers `typescript >=4.8.4 <6.1.0`. TS 7 is the Go port; the lint toolchain has not caught up.           |
| **eslint**     | `10.8.0`         | `^9.39.5` | `eslint-plugin-react@7.37.5` peers `eslint ^9.7`; `eslint-plugin-jsx-a11y@6.10.2` peers `^9`. Both are mandated by AGENTS.md. |

**Rejected:** `--force`-installing the newer majors and living with broken peers. A lint
setup that only works because the resolver was told to look away is a lint setup that
fails on someone else's `pnpm install`. The pins are recorded inline in
`pnpm-workspace.yaml` so the next person to try the upgrade finds the reason at the
point of the change, not just here.

`@types/node` is a third, milder case: latest is `26.x`, pinned `^24.13.3` to track the
runtime major in `.nvmrc`. Type definitions describing APIs the runtime does not have is
a lie the compiler will happily believe.

### `motion`, not `framer-motion`

Framer Motion has shipped as `motion` since v11; `framer-motion` is the legacy name.
React entry point is `motion/react`. Same library, current name.

### Versions live in a pnpm catalog, not in six package.json files

Every shared dependency is declared once in `pnpm-workspace.yaml` under `catalog:`, and
workspaces reference `"typescript": "catalog:"`.

**Rejected:** per-package version ranges. With six workspaces sharing React, TypeScript,
ESLint and Zod, drift is not a risk, it is a certainty — and the failure mode (two
copies of React, two Zod instances failing `instanceof`) is expensive to diagnose and
trivial to prevent.

### No package may run a postinstall script

`allowBuilds: { esbuild: false, sharp: false }`.

pnpm 11 denies build scripts by default and asks about the two candidates. Both ship
their native binary as a **platform-specific optional dependency** (`@esbuild/darwin-arm64`,
`@img/sharp-*`), so the install script only re-verifies bytes pnpm already placed on
disk. Denying it costs nothing and removes the whole arbitrary-code-on-install class.

Proven, not assumed: `pnpm build` and `pnpm validate` are green with both denied.

The libSQL driver is pure JS and never appears on this list. That was a reason for
choosing it over `better-sqlite3`.

### Workspace packages are consumed as source, not built

`apps/web` lists `@calator/ui`, `@calator/sdk` and `@calator/schemas` in
`transpilePackages`; none of them has a build step or a `dist/`.

**Rejected:** `tsup`/`tsc` per package. It would buy nothing here — there is one
consumer, and it is a bundler that reads TypeScript natively — while adding a build
graph to keep warm and a class of bug where you debug yesterday's `dist/`.

### `apps/e2e` is a workspace, and its script is not called `test`

Playwright lives in its own workspace (per AGENTS.md) and its script is `e2e`, not
`test`. `pnpm test` is turbo's unit-test task and fans out across every workspace; had
the script been named `test`, the whole Playwright suite would ride along with every
unit-test run and with the Stop hook. Root exposes it as `pnpm test:e2e`.

### `pnpm lint` runs through turbo, not `eslint .` from the root

Each workspace owns an `eslint.config.js` that composes the right layer from
`@calator/config` (base / react / next). Flat config does **not** auto-discover nested
config files, so a root `eslint .` would apply one layer — most likely the wrong one —
to the entire tree.

**Rejected:** one root flat config with `files:` globs per workspace. It would make a
root-level `eslint <path>` work, but it centralises rules that belong to the packages
that live by them, and it forfeits turbo's per-workspace lint cache.

Consequence, deliberate: in `validate.sh`, Prettier takes **paths** while typecheck,
lint and test go through turbo `--filter`. AGENTS.md describes ESLint as path-scoped;
this is the one place the implementation knowingly differs from that sentence, for the
reason above.

### Prettier plugins are resolved to absolute URLs inside `packages/config`

`packages/config/prettier/index.js` wraps both plugin specifiers in
`import.meta.resolve()`.

Prettier resolves bare plugin strings from the **working directory**. Under pnpm's
strict `node_modules`, the plugins are only visible to `@calator/config`, which declares
them — so a bare string works inside `packages/config` and fails at the repo root, which
is exactly where `pnpm format` runs. Symptom was
`Cannot find package '@ianvs/prettier-plugin-sort-imports' imported from …/noop.js`.

**Rejected:** duplicating the two plugins as root devDependencies. That fixes the root
and leaves every other cwd broken, and it puts the version in two places.

### `apps/web/tsconfig.json` has `paths` but no `baseUrl`

TypeScript 6 emits TS5101 (`'baseUrl' is deprecated`) and TS 7 removes it. Since TS 5,
`paths` entries resolve relative to the tsconfig that declares them, which is what the
`~/*` → `./src/*` mapping wanted anyway.

### `vitest run --passWithNoTests`

A workspace with no tests yet must not fail the gate — otherwise the gate cannot be
green until the last test is written, and a gate that is never green is a gate nobody
runs. **Cost, accepted knowingly:** it also masks "my tests stopped being discovered."
Revisit once every workspace has a real suite.

### `.mcp.json` carries four servers, not the three in AGENTS.md's JSON block

AGENTS.md's prose mandates four MCP servers but its JSON example lists three — the
Next.js DevTools entry is missing. Resolved in favour of the prose. The server is
`next-devtools-mcp`, published by Vercel (`github.com/vercel/next-devtools-mcp`).

### Routes live at `apps/web/src/app/**`

The kickoff prompt says `src/app/api/**`; the `create-feature` skill says
`apps/web/app/`. Resolved in favour of the prompt and of the `~/*` → `./src/*` path
alias, which only makes sense with a `src/` root.

### The `@calator/db` boundary is a lint error, not a convention

`packages/config/eslint/next.js` bans importing `@calator/db` anywhere in
`apps/web/src/**` except `src/app/api/**`.

The CSR doctrine — pages and components reach data only through `@calator/sdk` over
HTTP — is the kind of rule that erodes the first time someone is in a hurry. Written
down it is a preference; as a lint error with a message pointing at the AGENTS.md
section, it is a decision. Same for `react/function-component-definition`, which
enforces "named function declarations, no arrow components."

### `scripts/validate.sh` collects failures instead of stopping at the first

`set -uo pipefail` deliberately without `-e`; every step runs and the report lists all
failures with their output. A gate that dies on step one costs four runs to learn four
things.

`--hook` exits **2**, not 1: Claude Code treats exit 2 as "block the turn and feed
stderr back to the model." Any other non-zero is just a failed command it can ignore. A
`stop_hook_active` guard short-circuits the re-entry, or a permanently red tree becomes
an infinite loop.

### There is deliberately no `SubagentStop` hook

A stop hook cannot know which workspace a subagent owned, so it could only validate the
whole repo — meaning parallel subagents would fail each other's turns on half-written
code they don't own. Scope comes from the caller instead: every subagent prompt ends
with `./scripts/validate.sh --scope <its workspace>`.

### `PostToolUse` runs Prettier only, and always exits 0

ESLint's flat-config startup is ~1s per invocation; paying it on every Edit is a real
throughput tax for a check the Stop hook already runs, cached, over everything. And a
formatter that can block a turn can strand an agent mid-edit on a file Prettier has no
parser for — hence `--ignore-unknown` and an unconditional `exit 0`.

### CI is three independent jobs

`verify` (format → typecheck → lint → unit → build), `e2e`, `a11y` — no `needs:`
between them. A chain reports the first failure; independent jobs report every failure,
so one push tells the whole truth. `verify` runs `./scripts/validate.sh`, the same
script the Stop hook runs, so CI and the local gate cannot drift into disagreeing about
what "green" means.
