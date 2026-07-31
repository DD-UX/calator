'use client';

// Exports hooks that call `useReducedMotion`. Marking the module is safe as well as
// correct here: PRESS/TAP/NO_PRESS are consumed only by client components (in the kit and
// in apps/web alike), so nothing on the server side ever reads these constants — which it
// could not, since every export of a 'use client' module arrives there as a reference.
import { useReducedMotion } from 'motion/react';

/**
 * Motion vocabulary — one tuned spring, three presets.
 *
 * This is the kit-wide language of tactile response. Every interactive component
 * uses one of these presets so the whole system reacts to the pointer with a
 * single, coherent feel — and retuning this one spring retunes everything.
 *
 * Scale/opacity/transform only; never animate layout properties (width, height,
 * padding, margin, gap) as they trigger reflow and strobe when list items resize.
 */

const SPRING = { type: 'spring', stiffness: 500, damping: 30 } as const;

/**
 * PRESS — the tactile squash for action primitives.
 *
 * Hover lifts slightly (1.02), tap compresses noticeably (0.94) — the visual
 * analogue of a physical button. Use for: Button, IconButton, the heart.
 */
export const PRESS = {
  whileHover: { scale: 1.02 },
  whileTap: { scale: 0.94 },
  transition: SPRING,
} as const;

/**
 * TAP — tap-only response for controls that own their hover language.
 *
 * No hover scale (the control paints itself on hover, or is always-visible like
 * a tab); tap is a subtle 0.97 compression acknowledging the press. Use for: tabs,
 * menu rows, pills, chips with their own hover states.
 */
export const TAP = {
  whileTap: { scale: 0.97 },
  transition: SPRING,
} as const;

/**
 * NO_PRESS — the null preset for disabled controls.
 *
 * A disabled control is inert: no hover, no tap, no motion. Also used under
 * `prefers-reduced-motion` so motion-sensitive users see static controls.
 */
export const NO_PRESS = {} as const;

/**
 * usePressPreset — resolve PRESS or NO_PRESS based on disabled + reduced-motion.
 *
 * Returns PRESS when interactive (not disabled, motion allowed), NO_PRESS otherwise.
 * Spread the result onto a motion.* element: `<motion.button {...usePressPreset(disabled)} />`.
 */
export function usePressPreset(disabled?: boolean) {
  const reducedMotion = useReducedMotion();
  return disabled || reducedMotion ? NO_PRESS : PRESS;
}

/**
 * useTapPreset — resolve TAP or NO_PRESS based on disabled + reduced-motion.
 *
 * Returns TAP when interactive (not disabled, motion allowed), NO_PRESS otherwise.
 */
export function useTapPreset(disabled?: boolean) {
  const reducedMotion = useReducedMotion();
  return disabled || reducedMotion ? NO_PRESS : TAP;
}
