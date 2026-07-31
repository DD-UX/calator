# Changelog

All notable changes to Călător are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), the
versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html), and the
entries are generated from [Conventional Commits](https://www.conventionalcommits.org)
by `scripts/release.mjs`. Releases mark **milestones**, not pushes: a version is cut
when a phase lands and the full gate is green.

## [Unreleased]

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
