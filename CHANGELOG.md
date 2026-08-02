# Changelog

All notable changes to Călător are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), the
versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html), and the
entries are generated from [Conventional Commits](https://www.conventionalcommits.org)
by `scripts/release.mjs`. Releases mark **milestones**, not pushes: a version is cut
when a phase lands and the full gate is green.

## [Unreleased]

## [1.0.2] — 2026-08-02

### Documentation

- expand next-steps with detailed product ideas and fixes (`4d2c93b`)

## [1.0.1] — 2026-08-02 — The filters tell the truth — prices in the unit the API reads, and dates that travel

### Added

- **stays:** filter by dates, and carry them into the stay (`8d6a9c2`)

### Fixed

- **ui:** give pressable things a pointer again (`a4d076a`)
- **stays:** resync the filter panel when the URL clears it (`13afd5b`)
- **stays:** send the price filter in cents, the unit the API actually reads (`752a11d`)

### Documentation

- re-shoot the search comps now that the panel holds a calendar (`459112a`)
- strike the two next-steps the date filter just delivered (`b7d09d3`)

## [1.0.0] — 2026-08-02 — Submission-ready

### Added

- **web:** serve the design system at /design on the deploy (`e40980c`)

### Changed

- **web:** rename the design system route to /design-system (`bb6c48f`)

### Fixed

- **stays:** align the toolbar on its baseline and let cards fill their row (`8c67082`)

### Documentation

- add the full next-steps catalog and trim README to point at it (`c39596b`)
- point at the live deploy, and stop promising an env file nothing loads (`e1f71a9`)

## [0.5.1] — 2026-08-01 — Documentation only — the hosted path written down, and a guardrail described honestly

### Documentation

- say how to run this against a hosted database, and stop overselling a guardrail (`5a4cdbb`)
- describe the 0.5.0 release in prose (`b963bc5`)

## [0.5.0] — 2026-08-01 — The account remembers — reviews you wrote, stays you saved, mutations that ask who you are

A review round of the 0.4.0 tree turned up thirteen findings, and working through them
turned out to be one theme wearing thirteen hats: the app had a demo user but no notion
of a session. Mutations trusted whatever the client sent. Anyone could review a stay they
had never slept in. The account chip opened a full-screen takeover because there was
nothing small enough to put in a menu. So identity became real — as real as a
no-auth-by-design demo can be — and the surfaces a returning visitor expects grew around
it.

Every mutation now requires a session and resolves the author server-side; no route reads
a user id out of a request body, and `/api/users/me/*` keeps identity out of the URL
entirely, so there is no id for anyone to change. A review is refused unless the writer
has a **confirmed** booking that has already checked out, which is a rule the server
enforces and the details page respects by not offering the form to strangers. `/reviews`
collects the three answers that follow from that: what you wrote, what you still owe, and
what hosts wrote about you. Around it sit the smaller returns — the header counting what
you love, a dropdown where the takeover was, a confirmation page that prints as an
eTicket, a lightbox you can swipe.

The last commit before the tag is the one for whoever clones this next: `pnpm showcase`
seeds only a database that has never been seeded, then runs the app and the design system
together. `pnpm db:setup && pnpm dev` looks like the same thing and is not — the seed is
idempotent by deletion, so typing that pair twice destroys the booking made the first
time and says nothing about it. The gate for this release: 113 unit-test files, 18
Playwright runs across seven specs on desktop and Pixel 7, and axe clean over every story
in both themes.

### Added

- **scripts:** add `pnpm showcase`, the one command to hand a new reader (`cac03da`)
- **web:** make the lightbox swipeable, findable, and worth opening (`3aa00c6`)
- **web:** keep the chosen trip in the details URL (`f3fac20`)
- **stays,favorites:** metadata style treatment and verification (`0bb42e2`)
- **stays:** add entrance motion to results grid (`3d89a38`)
- **ui:** add per-type color coding for stay classification (`8f6e217`)
- **stays:** merge search + sort toolbar, upgrade heart to FAB spec (`2372d68`)
- **confirmation:** transform confirmation into printable eTicket (`427f80e`)
- **web:** the header keeps count of what you love (`dfb389b`)
- **web:** the account chip becomes a menu instead of a takeover (`8eb7794`)
- **ui:** let a dropdown row keep its href (`11b58d7`)
- **web:** stay details stops asking strangers to review the place (`72ed681`)
- **web:** add /reviews, where a review is written from now on (`ffcc234`)
- **sdk:** reach the review feeds, and tell 401 apart from 403 (`013d45a`)
- **web:** refuse a review nobody earned (F4) (`e11c6e6`)
- **web:** serve the three review feeds a signed-in user owns (F3) (`e5cd893`)
- **schemas:** contract the review world a signed-in user owns (`8b6fb46`)
- **web:** require a real session for every mutation (F5) (`0b9661d`)
- **stay-details:** show two months in the booking sheet when they fit (`fba9ed0`)
- **ui:** add DropdownMenu primitive (`67fda73`)
- **seed:** add deterministic guest reviews (`70e055d`)
- **ui:** add Avatar primitive with initials helper (`80c1dc4`)
- **db:** add guest_reviews table and schema (`6e66588`)
- **api:** add unauthorized and forbidden error codes (`cb20579`)

### Changed

- **web:** drop the cast that would hide a fifth stay type (`93a00b8`)
- **web:** ask who you are before asking what you wrote (`4221174`)

### Fixed

- **web:** give the phone back the width the filter rail was holding (`0544553`)
- **ui:** stop the account menu hiding the page it sits on (`b112f3f`)
- **ui:** darken the apartment badge until it can be read (`5eb9cc2`)
- **e2e:** let the first visitor through the gate before booking (`1edebfb`)
- **stay-details:** stop the native image drag eating the lightbox swipe (`9251fed`)
- **stay-details:** show one photo on a phone, not five (`42fd758`)
- **ui:** let a sold-out night look different from a square of filler (`ba868c7`)
- **stay-details:** end the bar's clearance where the bar itself ends (`e9b046f`)
- **ui:** darken modal backdrops in both themes, and let consumers place focus (`fb538ef`)
- **web:** stop the booking panel from sticking underneath the header (`c52506d`)
- **web:** print the ticket's link against the host it was printed from (`5974b31`)
- **web:** stop splitting a date on a comma this locale never writes (`8bb0b23`)
- **confirmation:** correct test mock to match StayModel schema (`743c5e5`)
- **confirmation:** correct print stylesheet to show ticket content (`46a157c`)
- **web:** make a trip to review look like a trip, not a table row (`3b9bd8b`)
- **db:** give the demo user reviews she has already written (`3accbdb`)
- **web:** stop the review dialog doubling its own gutter (`3102d37`)
- **ui:** put a dialog's actions where the pointer already is (`9073f83`)
- **web:** let a state block sit at the depth it is actually at (`8530326`)
- **web:** name the review trigger after the stay it belongs to (`8384ccd`)
- **web:** answer 400 to a malformed body instead of 500 (`ca2ee1e`)
- **web:** make the welcome gate and the mutations agree on what a session is (`1abda62`)
- **ui:** size the calendar to its grid instead of stretching it (`61140a7`)
- **web:** stop the details page refetching itself forever (`de799ef`)

### Documentation

- re-shoot the comps and make the README describe what actually shipped (`42fa6bf`)
- record what the browser pass found that the suites could not (`bd72fc8`)
- make F1 binding, and record what four screenshot passes found (`64fd4c2`)
- record the bug a green laptop could not see (`14737f9`)

### Internal

- **smoke:** prove a page is a window, not a copy (`3774db8`)
- **e2e:** guard the favourite that was let go of (`b85e6b4`)
- **ui:** fix Badge test lint error - use unmount instead of empty fragment (`d051917`)
- **e2e:** walk the review the way the product now works (`109704b`)
- **smoke:** prove the review gate and the session wall over real HTTP (`f8c0c2d`)

## [0.4.1] — 2026-07-31 — Green on a fresh clone — the folder libSQL never made

### Fixed

- **db:** create the folder libSQL will not create for itself (`cee7592`)

### Documentation

- describe the 0.4.0 release in prose (`04744fb`)

## [0.4.0] — 2026-07-31 — The app itself — every screen, and a browser that proves it

Seven features, every screen of the golden path, and the first release where a machine
walks the product the way a person would. Everything domain-shaped crosses the wire
through `@calator/sdk` — no page imports the database — so the network tab stays a
grading surface rather than an implementation detail. Every async surface speaks:
structural-twin skeletons on first load, a delayed spinner on the one mutation that
matters, designed empty and error states rather than defaulted ones.

The Playwright suite is the headline. It runs six specs twice, desktop and Pixel 7,
against a production build on a freshly seeded local file — and on its first green run it
found two shipped defects the 88 unit-test files were structurally unable to see, because
they mock the very hooks that carried them: `/stays` never re-fetched when the URL
changed, and `useAsyncResource` reported "loaded, zero results" before it had asked a
question. Both are fixed here with regression tests. The visual sweep earned its place
the same way, catching four more — a booking flow unreachable on a phone, a tax computed
off the wrong base, a calendar a day out west of Greenwich, and a disabled link that was
never disabled at all.

### Added

- **web:** catch the four failures at the four levels that can recover from them (`c55a245`)
- **web:** give a shared link an identity of its own (`09e75f7`)
- **web:** build the booking confirmation at /bookings/[code] (`75563d4`)
- **web:** build checkout with its three failure outcomes (`3d1b300`)
- **web:** build the favorites page (`17922b1`)
- **web:** build the stay details page (`4645bae`)
- **web:** build the stays search page (`7051fd6`)
- **web:** build the welcome gate at / (`cccae8f`)
- **web:** add the session endpoints and the shell that stands behind them (`a57c9bc`)
- **web:** build the features/common foundation every page composes (`ea9f51f`)
- **sdk:** add the session contract for entering and leaving (`d76d612`)
- **web:** resolve the theme from a cookie so the server renders it correctly (`7513446`)

### Changed

- **schemas:** split the booking write shape from its cross-field rule (`fadb5cc`)

### Fixed

- **web:** stop the lists claiming to be empty before they have asked (`d7f861e`)
- **web:** make the booking flow reachable on a phone, and priced the same everywhere (`9f26935`)
- **web:** give the page buttons a thumb-sized target, and record the sweep (`b52bb4d`)
- **web:** show the visitor whose name is on the button (`b8eebcb`)
- **web:** repair three defects a browser found and no test could (`3f2aa06`)
- **ui:** let a field shrink, so two of them fit a phone (`0911523`)
- **ui:** declare the client boundary the kit had been inheriting (`1888df4`)
- **web:** give the layout the only h1 and picked dates the local day (`3363069`)
- **ui:** make the motion vocabulary and the display family reachable (`343a42c`)
- **web:** log 4xx as warn and 5xx as error, not everything as info (`f3e74e1`)

### Documentation

- true the checklist against the source, not against itself (`c6b3ed4`)
- write the README a reviewer can actually start from (`24c83ee`)
- record wave 3a, and the boundary bug that only HTTP could see (`4424966`)
- record the wave-2 audit and true the checklist to it (`68c708f`)
- record the wave-1 audit and true the checklist to it (`52ea3c1`)
- record what wave 0 landed and what the tree taught us doing it (`7aeeb59`)
- true the checklist up to the harness and the theme cookie (`8dab9e1`)
- **ui:** record the runner's sweep rate, not the laptop's, next to the budget (`09a55ee`)

### Internal

- **e2e:** drive the golden path and its guardrails in a real browser (`4b645fd`)
- **api:** smoke all ten route handlers over HTTP (`06b3915`)
- **web:** scaffold the feature folders and record the pages phase plan (`b7776ce`)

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
[0.4.0]: https://github.com/DD-UX/calator/compare/v0.3.2...v0.4.0
[0.4.1]: https://github.com/DD-UX/calator/compare/v0.4.0...v0.4.1
[0.5.0]: https://github.com/DD-UX/calator/compare/v0.4.1...v0.5.0
[0.5.1]: https://github.com/DD-UX/calator/compare/v0.5.0...v0.5.1
[1.0.0]: https://github.com/DD-UX/calator/compare/v0.5.1...v1.0.0
[1.0.1]: https://github.com/DD-UX/calator/compare/v1.0.0...v1.0.1
[1.0.2]: https://github.com/DD-UX/calator/compare/v1.0.1...v1.0.2
