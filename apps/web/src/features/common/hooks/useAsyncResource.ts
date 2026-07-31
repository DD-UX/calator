'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError } from '@calator/sdk/errors';

import type { AsyncResourceType, AsyncStatusType } from '../types/async-resource.types.ts';
import { ASYNC_STATUS } from '../types/async-resource.types.ts';

/**
 * One fetch, its four states, and an abort — without an effect deciding when it runs.
 *
 * `load()` is a function the caller invokes at the moment it has a reason to. That is the
 * imperative-first rule in one line: an effect that watches a filter and re-fetches is
 * fire-and-forget, cannot be awaited, and fires twice or not at all depending on how the
 * dependency array was written. A `load()` the caller `await`s does the same work at a
 * time somebody chose.
 *
 * The ONE effect in this file is cleanup — aborting the in-flight request when the
 * component unmounts. That is synchronising with an external system, which is what
 * `useEffect` is actually for.
 *
 * Every call aborts the previous one, so a fast typist filtering a grid cannot have an
 * early response land after a later one and win. `AbortError` is swallowed rather than
 * surfaced: a request the app itself cancelled is not a failure the user should read
 * about.
 */
export function useAsyncResource<TData>(
  fetcher: (signal: AbortSignal) => Promise<TData>,
): AsyncResourceType<TData> {
  const [status, setStatus] = useState<AsyncStatusType>(ASYNC_STATUS.idle);
  const [data, setData] = useState<TData | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  const controllerRef = useRef<AbortController | null>(null);

  // The fetcher is almost always an inline closure over props, so it is a new function on
  // every render. Holding it in a ref keeps `load` stable, which is what lets
  // `useInitialLoad` depend on `load` without re-running on every keystroke.
  //
  // The write happens in an effect, not in the render body, because a render can be thrown
  // away — React may render this component and never commit it, and a ref mutated during
  // that render would leak a fetcher that closed over state the user never saw. The
  // `useRef` initializer covers the only moment the effect has not yet run: the first
  // render, where the argument and the ref are the same function anyway.
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const load = useCallback(async (): Promise<TData | null> => {
    controllerRef.current?.abort();

    const controller = new AbortController();
    controllerRef.current = controller;

    setStatus(ASYNC_STATUS.loading);
    setError(null);

    try {
      const result = await fetcherRef.current(controller.signal);

      // A newer call already started; its result is the one that should win.
      if (controller.signal.aborted) return null;

      setData(result);
      setStatus(ASYNC_STATUS.ready);

      return result;
    } catch (caught) {
      if (controller.signal.aborted) return null;

      setError(
        caught instanceof ApiError
          ? caught
          : ApiError.fromNetworkError(caught instanceof Error ? caught : new Error(String(caught))),
      );
      setStatus(ASYNC_STATUS.error);

      return null;
    }
  }, []);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
    };
  }, []);

  return {
    status,
    data,
    error,
    isFirstLoad: status === ASYNC_STATUS.loading && data === null,
    isRefreshing: status === ASYNC_STATUS.loading && data !== null,
    load,
  };
}
