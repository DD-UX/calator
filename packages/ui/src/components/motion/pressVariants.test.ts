import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { NO_PRESS, PRESS, TAP, usePressPreset, useTapPreset } from './pressVariants.ts';

vi.mock('motion/react', () => ({
  useReducedMotion: vi.fn(() => false),
}));

describe('pressVariants', () => {
  describe('usePressPreset', () => {
    it('returns PRESS when not disabled and motion is allowed', () => {
      const { result } = renderHook(() => usePressPreset(false));
      expect(result.current).toBe(PRESS);
    });

    it('returns NO_PRESS when disabled', () => {
      const { result } = renderHook(() => usePressPreset(true));
      expect(result.current).toBe(NO_PRESS);
    });

    it('returns NO_PRESS when reduced motion is preferred', async () => {
      const { useReducedMotion } = await import('motion/react');
      vi.mocked(useReducedMotion).mockReturnValueOnce(true);

      const { result } = renderHook(() => usePressPreset(false));
      expect(result.current).toBe(NO_PRESS);
    });

    it('returns NO_PRESS when disabled AND reduced motion is preferred', async () => {
      const { useReducedMotion } = await import('motion/react');
      vi.mocked(useReducedMotion).mockReturnValueOnce(true);

      const { result } = renderHook(() => usePressPreset(true));
      expect(result.current).toBe(NO_PRESS);
    });
  });

  describe('useTapPreset', () => {
    it('returns TAP when not disabled and motion is allowed', () => {
      const { result } = renderHook(() => useTapPreset(false));
      expect(result.current).toBe(TAP);
    });

    it('returns NO_PRESS when disabled', () => {
      const { result } = renderHook(() => useTapPreset(true));
      expect(result.current).toBe(NO_PRESS);
    });

    it('returns NO_PRESS when reduced motion is preferred', async () => {
      const { useReducedMotion } = await import('motion/react');
      vi.mocked(useReducedMotion).mockReturnValueOnce(true);

      const { result } = renderHook(() => useTapPreset(false));
      expect(result.current).toBe(NO_PRESS);
    });

    it('returns NO_PRESS when disabled AND reduced motion is preferred', async () => {
      const { useReducedMotion } = await import('motion/react');
      vi.mocked(useReducedMotion).mockReturnValueOnce(true);

      const { result } = renderHook(() => useTapPreset(true));
      expect(result.current).toBe(NO_PRESS);
    });
  });
});
