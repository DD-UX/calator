import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '@calator/sdk/errors';

import { ASYNC_STATUS } from '../types/async-resource.types.ts';
import { useAsyncResource } from './useAsyncResource.ts';

describe('useAsyncResource', () => {
  it('starts idle and fetches nothing until load is called', () => {
    const fetcher = vi.fn().mockResolvedValue('data');

    const { result } = renderHook(() => useAsyncResource(fetcher));

    expect(result.current.status).toBe(ASYNC_STATUS.idle);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('counts the idle first render as a first load, not as an empty result', () => {
    /*
     * REGRESSION: keyed on `loading` alone, `isFirstLoad` was false on the render before
     * `useInitialLoad`'s effect fires. Screens read readiness as `!isFirstLoad && !error`,
     * so the opening frame of every list was "ready, with nothing in it" — `/stays`
     * server-rendered "No stays found" on visits that were about to return two dozen.
     */
    const { result } = renderHook(() => useAsyncResource(async () => 'stays'));

    expect(result.current.isFirstLoad).toBe(true);
    expect(result.current.isRefreshing).toBe(false);
  });

  it('resolves to ready and returns the data from load itself', async () => {
    const { result } = renderHook(() => useAsyncResource(async () => 'stays'));

    // The RETURN VALUE is the point: a caller that needs to act on the result awaits it
    // rather than watching state with a second effect.
    let returned: string | null = null;
    await act(async () => {
      returned = await result.current.load();
    });

    expect(returned).toBe('stays');
    expect(result.current.status).toBe(ASYNC_STATUS.ready);
    expect(result.current.data).toBe('stays');
  });

  it('reports isFirstLoad only while there is nothing on screen yet', async () => {
    const { result } = renderHook(() => useAsyncResource(async () => 'first'));

    await act(async () => {
      await result.current.load();
    });

    expect(result.current.isFirstLoad).toBe(false);
    expect(result.current.isRefreshing).toBe(false);
  });

  it('keeps the previous data while a refresh is in flight', async () => {
    let resolveSecond: ((value: string) => void) | undefined;
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce('page one')
      .mockImplementationOnce(
        () =>
          new Promise<string>((resolve) => {
            resolveSecond = resolve;
          }),
      );

    const { result } = renderHook(() => useAsyncResource(fetcher));

    await act(async () => {
      await result.current.load();
    });

    act(() => {
      void result.current.load();
    });

    // Blanking here is what makes a filter change flash an empty grid.
    expect(result.current.data).toBe('page one');
    expect(result.current.isRefreshing).toBe(true);
    expect(result.current.isFirstLoad).toBe(false);

    await act(async () => {
      resolveSecond?.('page two');
    });

    await waitFor(() => expect(result.current.data).toBe('page two'));
  });

  it('captures an ApiError as-is rather than rewrapping it', async () => {
    const apiError = new ApiError(404, 'not_found', 'Stay not found.');
    const { result } = renderHook(() =>
      useAsyncResource(async () => {
        throw apiError;
      }),
    );

    await act(async () => {
      await result.current.load();
    });

    expect(result.current.status).toBe(ASYNC_STATUS.error);
    expect(result.current.error).toBe(apiError);
  });

  it('wraps a non-ApiError throw so callers have exactly one error type', async () => {
    const { result } = renderHook(() =>
      useAsyncResource(async () => {
        throw new TypeError('fetch failed');
      }),
    );

    await act(async () => {
      await result.current.load();
    });

    expect(result.current.error).toBeInstanceOf(ApiError);
  });

  it('lets the later of two overlapping calls win', async () => {
    const resolvers: ((value: string) => void)[] = [];
    const fetcher = vi.fn(
      () =>
        new Promise<string>((resolve) => {
          resolvers.push(resolve);
        }),
    );

    const { result } = renderHook(() => useAsyncResource(fetcher));

    act(() => {
      void result.current.load();
      void result.current.load();
    });

    // Resolve the FIRST (aborted) call last, so it would overwrite the second if the
    // abort check were missing — the exact race a fast typist produces.
    await act(async () => {
      resolvers[1]?.('second');
      resolvers[0]?.('first');
    });

    await waitFor(() => expect(result.current.data).toBe('second'));
  });

  it('aborts the in-flight request when the component unmounts', async () => {
    const seen: AbortSignal[] = [];
    const { result, unmount } = renderHook(() =>
      useAsyncResource((signal) => {
        seen.push(signal);
        return new Promise<string>(() => {});
      }),
    );

    act(() => {
      void result.current.load();
    });

    expect(seen[0]?.aborted).toBe(false);
    unmount();
    expect(seen[0]?.aborted).toBe(true);
  });
});
