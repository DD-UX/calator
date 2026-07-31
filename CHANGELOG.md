# Changelog

All notable changes to Călător are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), the
versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html), and the
entries are generated from [Conventional Commits](https://www.conventionalcommits.org)
by `scripts/release.mjs`. Releases mark **milestones**, not pushes: a version is cut
when a phase lands and the full gate is green.

## [Unreleased]

## [0.3.2] — 2026-07-31 — The sweep gets a budget that grows with the catalogue

### Fixed

- **ui:** budget the a11y sweep by story count instead of Playwright's default (`50d5993`)

## [0.3.1] — 2026-07-31 — Green again — the sweep owns axe, the release owns its formatting

### Fixed

- **release:** format the changelog the release generates, before it is staged (`fd81f09`)
- **ui:** stop the a11y addon racing the sweep for axe's single lock (`0f30917`)

### Internal

- give the a11y job the cache-hit branch and an artifact to read (`998248b`)

## [0.3.0] — 2026-07-31 — The typed client, the design system, and an API that agrees with itself

### Added

- **ui:** controls, status and imagery primitives (`88edc9c`)
- **api:** implement bookings endpoints (create, retrieve by confirmation code) (`a5e9be3`)
- **api:** implement favorites endpoints (GET, PUT, DELETE) (`bc7582b`)
- **api:** implement stays endpoints (list, detail, availability) (`b4d2926`)
- **api:** implement GET /api/health and GET /api/me (`8185e04`)
- **web:** add server-only utilities (identity, logger, db, response) (`8633d53`)
- **ui:** add surfaces & overlays primitives (`303110c`)
- **ui:** foundation wave - tokens, motion, layout, a11y (`8b2eaac`)
- **sdk:** typed API client with safeParse validation (`9d66f3a`)

### Changed

- **web:** move route-handler internals to src/server and pin response shapes (`30ebe7e`)

### Fixed

- **api:** make search, the calendar and checkout agree on availability (`fb78e97`)
- **api:** remove the pino transport that was 500ing every endpoint (`dd0f3b1`)
- **ui:** let the toast be styled by the design system at all (`45e889f`)
- **ui:** dim disabled days, and make the stories that demonstrate them show any (`bda875d`)
- **ui:** stop the Select trigger wobbling and give the panel a real animation (`4271803`)
- **ui:** paint Calendar selection onto the element that carries the state (`a03ce56`)
- **ui:** mute with color, not opacity — the real contrast failures (`11e8b70`)
- **ui:** make overlays actually animate, and theme them from the root (`17d0786`)
- **ui:** move Storybook to 10 and make the a11y sweep report everything (`b91d005`)

### Documentation

- bring the checklist back to reality before tagging (`0b9f69c`)
- record the welcome gate composition spec in the work order (`64d0514`)
- record the continue work order that governs this round (`e578c76`)
- record the visual pass, and ignore the screenshots that produced it (`e812856`)
- plan the sdk and ui tracks before building them (`1ba78cd`)
- track every requirement and its status in a checklist (`8f5071c`)
- describe the data layer release in prose (`283af75`)

### Internal

- **release:** move every workspace with the tag, and start Storybook with dev (`6f034df`)
- **harness:** verify at boundaries, not per heartbeat (`7358a4a`)
- **ui:** stop the a11y sweep passing on an empty page and failing on a fade (`0bda4b9`)
- **ui:** wire Tailwind into Storybook — it had never once run (`4be9337`)
- **ui:** add the primitive dependencies to the catalog (`88fe51c`)

## [0.2.0] — 2026-07-31 — Data layer

Everything the app will read and write, and nothing that renders yet. `packages/schemas`
holds one Zod definition per concept — money as integer cents, date ranges half-open —
so the API, the forms and the seed all agree by construction instead of by review.
`packages/db` turns those into Drizzle tables whose invariants live in CHECK constraints
rather than in application code, and a seed that is deterministic: same anchor date in,
byte-identical rows out. `pnpm db:setup` builds a 24-stay world from a local SQLite file
with no account and no network.

### Added

- add the data layer — Zod contracts, Drizzle schema, deterministic seed (`403c9ae`)

### Fixed

- **release:** accept a bare `--` instead of rejecting it (`05110b6`)
- **ci:** green the e2e and a11y jobs and bump the action majors (`bbfc422`)
- anchor the db/ ignore rule so it stops hiding packages/db (`4fd2235`)

### Documentation

- record the release process and the CI decisions (`8dc5ccb`)

## [0.1.0] — 2026-07-31 — Foundation

The monorepo and the rules it runs by: pnpm workspaces with a version catalog, Turbo,
Next 16 on the App Router, and shared Prettier/ESLint/TypeScript configs in
`packages/config`. `scripts/validate.sh` is the single definition of green — the same
script backs `pnpm validate`, the agent's `Stop` hook and CI's `verify` job, so the
three cannot drift apart. No product code yet.

### Internal

- add a conventional-commit release process (`f7715e7`)
- scaffold the Călător monorepo (`d77b5ab`)
- first commit (`8891f66`)

[0.1.0]: https://github.com/DD-UX/calator/releases/tag/v0.1.0
[0.2.0]: https://github.com/DD-UX/calator/compare/v0.1.0...v0.2.0
[0.3.0]: https://github.com/DD-UX/calator/compare/v0.2.0...v0.3.0
[0.3.1]: https://github.com/DD-UX/calator/compare/v0.3.0...v0.3.1
[0.3.2]: https://github.com/DD-UX/calator/compare/v0.3.1...v0.3.2
