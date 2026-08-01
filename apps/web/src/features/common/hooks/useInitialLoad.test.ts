import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useInitialLoad } from './useInitialLoad.ts';

describe('useInitialLoad', () => {
  it('runs the loader once on mount', () => {
    const load = vi.fn();

    renderHook(() => useInitialLoad(load));

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('does not re-run when the component re-renders for other reasons', () => {
    const load = vi.fn();

    const { rerender } = renderHook(() => useInitialLoad(load));
    rerender();
    rerender();

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('re-runs when a route-derived dependency changes — a different slug is a different resource', () => {
    const load = vi.fn();

    const { rerender } = renderHook(({ slug }) => useInitialLoad(load, [slug]), {
      initialProps: { slug: 'alfama-tile-house' },
    });

    rerender({ slug: 'alfama-tile-house' });
    expect(load).toHaveBeenCalledTimes(1);

    rerender({ slug: 'baixa-loft' });
    expect(load).toHaveBeenCalledTimes(2);
  });

  /*
   * The regression that made the app look like it was reloading without end.
   *
   * The stay details screen fetches three resources in a chosen order, so its loader has
   * to be an inline closure rather than a `resource.load` reference. When the effect
   * depended on the function as well as the list, that new identity re-ran it on every
   * render — and the loader sets state, so the next render re-ran it again.
   */
  it('does not re-run when the loader is a new function on every render', () => {
    const spy = vi.fn();

    const { rerender } = renderHook(() =>
      useInitialLoad(async () => {
        spy();
      }),
    );

    rerender();
    rerender();
    rerender();

    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('calls the latest loader, not the one captured on mount', () => {
    const first = vi.fn();
    const second = vi.fn();

    const { rerender } = renderHook(({ load, slug }) => useInitialLoad(load, [slug]), {
      initialProps: { load: first, slug: 'alfama-tile-house' },
    });

    expect(first).toHaveBeenCalledTimes(1);

    rerender({ load: second, slug: 'baixa-loft' });

    expect(second).toHaveBeenCalledTimes(1);
    expect(first).toHaveBeenCalledTimes(1);
  });
});
