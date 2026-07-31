'use client';

import { useEffect } from 'react';

/**
 * The one sanctioned effect in the app: a screen's single initial fetch.
 *
 * AGENTS.md permits `useEffect` for "the single initial-load trigger of a screen" and
 * forbids it as an orchestrator. Putting that permitted case in its own named hook is what
 * keeps the distinction legible in a diff: `useInitialLoad(load)` is obviously the
 * sanctioned one, and any OTHER `useEffect` that appears in a feature folder is
 * immediately the thing to question in review.
 *
 * `dependencies` exists for the screens whose identity comes from the route — a details
 * page keyed by slug must re-run when the slug changes, because that is a different
 * resource, not a refresh of the same one. It is NOT the place to put filter state: a
 * filter change is something the user did, and belongs in the handler that ran when they
 * did it.
 */
export function useInitialLoad(load: () => void | Promise<unknown>, dependencies: unknown[] = []) {
  useEffect(() => {
    void load();
    // `load` is stable by construction (see `useAsyncResource`), so the caller's
    // dependency list is the whole trigger — spreading it here rather than nesting it
    // keeps the exhaustive-deps lint honest about what actually re-runs this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load, ...dependencies]);
}
