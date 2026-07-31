import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  DELAYED_FLAG_MINIMUM_VISIBILITY_MS,
  DELAYED_FLAG_RISING_MS,
  useDelayedFlag,
} from './useDelayedFlag.ts';

describe('useDelayedFlag', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns false immediately when immediate is false', () => {
    const { result } = renderHook(() => useDelayedFlag(false));
    expect(result.current).toBe(false);
  });

  it('does not show the flag for operations faster than the rising delay', () => {
    const { result, rerender } = renderHook(({ immediate }) => useDelayedFlag(immediate), {
      initialProps: { immediate: true },
    });

    expect(result.current).toBe(false);

    act(() => {
      vi.advanceTimersByTime(50);
    });

    expect(result.current).toBe(false);

    rerender({ immediate: false });

    act(() => {
      vi.runAllTimers();
    });

    expect(result.current).toBe(false);
  });

  it('shows the flag after the rising delay and holds it for the minimum visibility', () => {
    const { result, rerender } = renderHook(({ immediate }) => useDelayedFlag(immediate), {
      initialProps: { immediate: true },
    });

    expect(result.current).toBe(false);

    act(() => {
      vi.advanceTimersByTime(DELAYED_FLAG_RISING_MS);
    });

    expect(result.current).toBe(true);

    act(() => {
      vi.advanceTimersByTime(10);
    });

    rerender({ immediate: false });

    expect(result.current).toBe(true);

    act(() => {
      vi.advanceTimersByTime(DELAYED_FLAG_MINIMUM_VISIBILITY_MS - 10 - 1);
    });

    expect(result.current).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1);
    });

    expect(result.current).toBe(false);
  });

  it('holds the flag for the full minimum visibility even if the operation ends quickly', () => {
    const { result, rerender } = renderHook(({ immediate }) => useDelayedFlag(immediate), {
      initialProps: { immediate: true },
    });

    act(() => {
      vi.advanceTimersByTime(DELAYED_FLAG_RISING_MS);
    });

    expect(result.current).toBe(true);

    act(() => {
      vi.advanceTimersByTime(10);
    });

    rerender({ immediate: false });

    expect(result.current).toBe(true);

    act(() => {
      vi.advanceTimersByTime(DELAYED_FLAG_MINIMUM_VISIBILITY_MS - 10);
    });

    expect(result.current).toBe(false);
  });

  it('does not strobe on rapid toggles', () => {
    const { result, rerender } = renderHook(({ immediate }) => useDelayedFlag(immediate), {
      initialProps: { immediate: true },
    });

    act(() => {
      vi.advanceTimersByTime(50);
    });

    expect(result.current).toBe(false);

    rerender({ immediate: false });

    act(() => {
      vi.advanceTimersByTime(10);
    });

    expect(result.current).toBe(false);

    rerender({ immediate: true });

    act(() => {
      vi.advanceTimersByTime(DELAYED_FLAG_RISING_MS);
    });

    expect(result.current).toBe(true);
  });

  it('cleans up timers on unmount', () => {
    const { unmount } = renderHook(() => useDelayedFlag(true));

    act(() => {
      vi.advanceTimersByTime(50);
    });

    unmount();

    expect(() => {
      act(() => {
        vi.runAllTimers();
      });
    }).not.toThrow();
  });
});
