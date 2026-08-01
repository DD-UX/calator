/**
 * The tag a block-level state's title renders as, keyed by the depth it sits at.
 *
 * `StateEmpty` and `StateError` are the only components in the app that write a heading
 * without knowing what is above them: the same "Nothing here" can be the whole page (a
 * 404), a section of a page (an empty tab under `My reviews`), or a subsection (the
 * reviews list inside a stay, which is already two headings deep). A hardcoded tag is
 * therefore right in one of those three places and a lie in the other two.
 *
 * A VALUE MAP RATHER THAN A TEMPLATE. `` `h${level}` `` would typecheck as `string` and
 * hand JSX something it cannot narrow to an intrinsic element; the map keeps the union
 * (`'h2' | 'h3' | 'h4'`) and — more usefully — makes the set of legal depths a decision
 * this file owns. There is no `h5`: nothing in this app nests that far, and the day
 * something does, the fix is a new entry here and not a new tag invented at a call site.
 *
 * `h1` is absent on purpose. It belongs to the brand (AGENTS.md), and a state block is
 * never the brand.
 */
export const HEADING_LEVEL = { 2: 'h2', 3: 'h3', 4: 'h4' } as const;

export type HeadingLevelType = keyof typeof HEADING_LEVEL;

/**
 * The level a state block assumes when nobody says otherwise.
 *
 * TWO IS THE SAFE DEFAULT, NOT THE COMMON ONE — most call sites are in fact nested and
 * pass `3`. The choice is about which mistake a forgotten prop produces: defaulting to
 * the deeper level would put an `h3` directly under the brand `h1` on every page-replacing
 * error, and a SKIPPED level is the failure assistive tech actually trips over (it reads
 * as a missing section). Defaulting shallow can only ever produce a repeated level, which
 * is a flatter outline than intended but never a hole in one.
 */
export const DEFAULT_HEADING_LEVEL: HeadingLevelType = 2;
