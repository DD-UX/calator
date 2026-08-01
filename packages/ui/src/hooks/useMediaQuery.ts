'use client';

import { useCallback, useSyncExternalStore } from 'react';

/**
 * Whether a CSS media query currently matches.
 *
 * FOR THE CASES CSS CANNOT REACH, AND ONLY THOSE. A breakpoint that changes how something
 * LOOKS belongs in a Tailwind variant — `sm:flex-row` costs nothing, works before hydration
 * and cannot desynchronise. This hook is for the ones that change what is RENDERED: the
 * calendar's `numberOfMonths` is a number react-day-picker uses to decide how many grids to
 * build, and no class can turn one grid into two. Hiding a second month with `hidden` would
 * leave it in the accessibility tree and in the DOM, which is a worse answer than asking.
 *
 * `useSyncExternalStore` rather than `useState` + `useEffect`, for two reasons. It is the
 * API React provides for exactly this shape — subscribe to something outside React, read a
 * snapshot — so the subscription is not an effect pretending to be one. And it takes a
 * server snapshot, which is what keeps hydration honest: the server has no viewport, so it
 * answers `false`, the first client render answers `false` too, and the real value arrives
 * in the same commit as the subscription. The `useState`+`useEffect` version renders the
 * true value on the client's first pass and mismatches the HTML it is hydrating.
 *
 * `false` on the server is a deliberate choice of which way to be wrong: every caller
 * phrases its query as an ENHANCEMENT (`(min-width: …)` → show more), so the pre-hydration
 * frame is the smaller layout, which fits every viewport. Were a caller to invert that, the
 * first paint would overflow on a phone.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      // Guarded because this runs in jsdom too, where `matchMedia` is not implemented —
      // a unit test that renders a component using this should not have to stub the
      // browser to get a render out of it.
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return () => {};
      }

      const list = window.matchMedia(query);
      list.addEventListener('change', onStoreChange);

      return () => list.removeEventListener('change', onStoreChange);
    },
    [query],
  );

  const getSnapshot = useCallback(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }

    return window.matchMedia(query).matches;
  }, [query]);

  const getServerSnapshot = useCallback(() => false, []);

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
