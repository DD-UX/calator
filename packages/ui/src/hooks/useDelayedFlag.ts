'use client';

// State and effects — client features by definition. The two DELAYED_FLAG_* constants are
// exported alongside the hook and are read only by client components and by tests, so the
// boundary costs nothing. See Button.tsx for why the directive is declared, not inherited.
import { useEffect, useRef, useState } from 'react';

/**
 * Anti-flash gate for loading spinners.
 *
 * Sub-perceptual work (< ~120ms) shows nothing; work that crosses the threshold
 * stays visible for a minimum duration (~320ms) so nothing strobes.
 *
 * USAGE: mutations use this to gate their spinner. First-load skeletons do NOT —
 * structural placeholders are the anti-shift tool; this hook is the anti-strobe tool.
 */

/**
 * Rising delay — work faster than this shows no spinner at all.
 *
 * 120ms is sub-perceptual: the user does not consciously notice the gap between
 * trigger and resolution, so flashing a spinner for that duration is pure noise.
 */
export const DELAYED_FLAG_RISING_MS = 120;

/**
 * Minimum visibility — once shown, the flag stays visible at least this long.
 *
 * 320ms prevents strobing: a spinner that appears for 30ms and vanishes reads as
 * a flicker rather than as feedback. Holding it for a minimum duration makes the
 * communication legible even when the operation finishes quickly.
 */
export const DELAYED_FLAG_MINIMUM_VISIBILITY_MS = 320;

export function useDelayedFlag(immediate: boolean): boolean {
  const [delayed, setDelayed] = useState(false);
  const shownAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (immediate) {
      const risingTimer = setTimeout(() => {
        setDelayed(true);
        shownAtRef.current = Date.now();
      }, DELAYED_FLAG_RISING_MS);

      return () => clearTimeout(risingTimer);
    }

    if (shownAtRef.current !== null) {
      const elapsed = Date.now() - shownAtRef.current;
      const remaining = DELAYED_FLAG_MINIMUM_VISIBILITY_MS - elapsed;

      if (remaining > 0) {
        const fallingTimer = setTimeout(() => {
          setDelayed(false);
          shownAtRef.current = null;
        }, remaining);

        return () => clearTimeout(fallingTimer);
      }
    }

    setDelayed(false);
    shownAtRef.current = null;
    return undefined;
  }, [immediate]);

  return delayed;
}
