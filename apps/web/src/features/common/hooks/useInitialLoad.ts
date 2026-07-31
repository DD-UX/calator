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
 * `dependencies` exists for the screens whose identity comes from the ROUTE — a details
 * page keyed by slug must re-run when the slug changes, because that is a different
 * resource, not a refresh of the same one. On `/stays` the applied search, filters and
 * sort live in the URL by design, so they are part of that identity too: the address is
 * what the fetch answers to.
 *
 * It is still NOT the place to put state the component itself owns. The line is whether
 * a change can happen WITHOUT a handler running — the back button rewrites the URL and
 * calls nothing, so route-borne state has to be watched; a draft filter panel's state
 * only ever changes because something in this app changed it, so it belongs in the
 * handler that did.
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
