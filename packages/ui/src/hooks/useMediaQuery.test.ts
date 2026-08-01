import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useMediaQuery } from './useMediaQuery.ts';

/**
 * jsdom implements no `matchMedia`, which is itself one of the cases under test: the hook
 * has to render rather than throw when the environment cannot answer. The rest of the specs
 * install a controllable fake so the "matches" value can be changed the way a real window
 * resize would change it.
 */
type ListenerType = () => void;

function installMatchMedia(initialMatches: boolean) {
  const listeners = new Set<ListenerType>();
  let matches = initialMatches;

  const matchMedia = vi.fn((query: string) => ({
    matches,
    media: query,
    addEventListener: (_event: string, listener: ListenerType) => listeners.add(listener),
    removeEventListener: (_event: string, listener: ListenerType) => listeners.delete(listener),
  }));

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: matchMedia,
  });

  return {
    matchMedia,
    setMatches(next: boolean) {
      matches = next;
      listeners.forEach((listener) => listener());
    },
    get listenerCount() {
      return listeners.size;
    },
  };
}

describe('useMediaQuery', () => {
  afterEach(() => {
    Reflect.deleteProperty(window, 'matchMedia');
    vi.restoreAllMocks();
  });

  it('reports whether the query matches', () => {
    installMatchMedia(true);

    const { result } = renderHook(() => useMediaQuery('(min-width: 640px)'));

    expect(result.current).toBe(true);
  });

  it('re-renders when the match changes, so a resize is picked up', () => {
    const media = installMatchMedia(false);

    const { result } = renderHook(() => useMediaQuery('(min-width: 640px)'));
    expect(result.current).toBe(false);

    act(() => media.setMatches(true));

    expect(result.current).toBe(true);
  });

  it('unsubscribes on unmount', () => {
    const media = installMatchMedia(false);

    const { unmount } = renderHook(() => useMediaQuery('(min-width: 640px)'));
    expect(media.listenerCount).toBe(1);

    unmount();

    expect(media.listenerCount).toBe(0);
  });

  /*
   * The reason the guards exist. A component that asks about the viewport should still be
   * renderable in a unit test, and jsdom ships no `matchMedia` — without this the hook
   * would make every consumer's test file stub the browser before it could mount anything.
   */
  it('answers false where matchMedia does not exist, instead of throwing', () => {
    expect(window.matchMedia).toBeUndefined();

    const { result } = renderHook(() => useMediaQuery('(min-width: 640px)'));

    expect(result.current).toBe(false);
  });
});
