/**
 * Deterministic gradients — a stable stand-in for an image that isn't there.
 *
 * WHY THIS LIVES IN `lib/` AND NOT INSIDE THE COMPONENT THAT USES IT:
 * it is a pure string→string function with no React in it, which makes it testable on
 * its own and reusable by anything that needs a placeholder identity — an avatar for a
 * reviewer with no photo, a map tile that hasn't tiled yet — without importing an image
 * component to get at it.
 *
 * WHY THIS IS NOT WHAT `Skeleton` USES, despite looking like a fit: a skeleton is a
 * STRUCTURAL placeholder whose whole job is to be ignorable — one neutral surface,
 * pulsing, saying "content is coming". A gradient here is the opposite: it is a stable
 * IDENTITY for a specific missing thing, so the same stay keeps the same colours on
 * every render and across page loads. Giving skeletons per-key colours would turn a
 * loading grid into a mosaic and make the pending state louder than the content.
 */

/**
 * The palette, drawn entirely from theme tokens rather than literal colours.
 *
 * This is what keeps the fallback inside the design system: because every stop is a
 * `--cal-*` custom property, a gradient placeholder re-themes with everything else when
 * the user flips classic ↔ neon, instead of being the one hardcoded rectangle on the
 * page that stays daylight-teal in the dark theme.
 */
const GRADIENTS = [
  'linear-gradient(135deg, var(--cal-accent) 0%, var(--cal-accent-hover) 100%)',
  'linear-gradient(135deg, var(--cal-surface-raised) 0%, var(--cal-surface-sunken) 100%)',
  'linear-gradient(135deg, var(--cal-gold) 0%, var(--cal-gold-soft) 100%)',
  'linear-gradient(135deg, var(--cal-ink-muted) 0%, var(--cal-surface-sunken) 100%)',
  'linear-gradient(135deg, var(--cal-accent-soft) 0%, var(--cal-accent) 100%)',
] as const;

/**
 * Destructured, not indexed, so it is typed as a definite string.
 *
 * Under `noUncheckedIndexedAccess` every `GRADIENTS[i]` is `string | undefined`, and the
 * tempting fix is `as string`. Pulling the first element out by destructuring gets the
 * same guarantee from the tuple's own type — the compiler knows a `readonly [A, B, ...]`
 * has a first element — so the assertion is never needed and a future edit that empties
 * the array fails to compile instead of failing at runtime.
 */
const [FIRST_GRADIENT] = GRADIENTS;

/**
 * A positive integer derived from a string — the classic djb2-ish shift-and-add.
 *
 * Deterministic and synchronous by design: the alternative, `crypto.subtle.digest`, is
 * async, which would make choosing a background colour an await point and push the
 * component into a loading state to render its own loading state.
 *
 * `hash & hash` is not a no-op: it coerces the accumulator back to a 32-bit signed int
 * after the shift, keeping the value inside the range where `<<` is well defined instead
 * of drifting into float territory on long strings.
 */
export function hashString(input: string): number {
  let hash = 0;
  for (let index = 0; index < input.length; index += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(index);
    hash = hash & hash;
  }
  return Math.abs(hash);
}

/**
 * Pick a gradient for a key — the same key always gets the same gradient.
 *
 * Stability is the entire point. A random pick would re-roll on every render, so a
 * failed image would flicker through colours on each parent state change, and two users
 * looking at the same listing would describe it differently.
 */
export function generateDeterministicGradient(key: string): string {
  // `?? FIRST_GRADIENT` is unreachable — a modulo of a non-empty array is always in
  // bounds — but writing it keeps the function total without an assertion. The cost is
  // one dead branch; the alternative is a cast that would also silently survive the
  // array becoming empty.
  return GRADIENTS[hashString(key) % GRADIENTS.length] ?? FIRST_GRADIENT;
}
