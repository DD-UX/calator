'use client';

import { useEffect, useRef } from 'react';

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
 *
 * `dependencies` IS THE WHOLE TRIGGER — `load` deliberately is not part of it.
 *
 * This used to depend on `[load, ...dependencies]`, on the reasoning that `load` is stable
 * by construction because `useAsyncResource` returns a `useCallback([])`. That holds for
 * the callers that hand over `resource.load` directly, and it is false the moment one
 * passes an inline closure — which the stay details screen must, because it fetches three
 * resources in a chosen order rather than one. A new function identity per render made the
 * effect re-run per render, and the `load()` inside it sets state, so the render that
 * followed re-ran it again: `GET /api/stays/[slug]` roughly every 8ms, forever, and the
 * page appearing to reload without end.
 *
 * A hook whose correctness depends on every caller remembering to memoize is a hook that
 * will break again. So the function goes in a ref, refreshed after each commit, and the
 * effect watches only what the doc above says it watches. The caller's list is now the
 * literal truth rather than an aspiration, and an inline `async () => {…}` is safe by
 * default — which is the only way it stays safe.
 */
export function useInitialLoad(load: () => void | Promise<unknown>, dependencies: unknown[] = []) {
  // Written in an effect, not in render: a render can be thrown away, and a ref mutated
  // during one would leak a closure over state that was never committed. The `useRef`
  // initializer covers the first render, where the argument and the ref are the same
  // function anyway. Declared BEFORE the load effect so that on a dependency change the
  // ref already holds this render's closure by the time the load effect reads it.
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    void loadRef.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies);
}
