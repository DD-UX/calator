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
});
