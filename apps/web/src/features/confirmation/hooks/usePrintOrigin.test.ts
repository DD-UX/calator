import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { usePrintOrigin } from './usePrintOrigin.ts';

describe('usePrintOrigin', () => {
  it('hands the running origin to CSS, quoted so `content` can concatenate it', () => {
    // The quotes are the assertion. An unquoted origin makes the `content` declaration
    // invalid, and an invalid declaration is dropped in silence — the printed ticket would
    // simply stop showing where its links go, with nothing anywhere saying why.
    renderHook(() => usePrintOrigin());

    expect(document.documentElement.style.getPropertyValue('--print-origin')).toBe(
      `"${window.location.origin}"`,
    );
  });

  it('takes the property back down, so it cannot outlive the page that meant it', () => {
    // The origin is set on the DOCUMENT, which every other screen shares. Left behind, it
    // would be a global that only one route ever had a reason to write.
    const { unmount } = renderHook(() => usePrintOrigin());

    unmount();

    expect(document.documentElement.style.getPropertyValue('--print-origin')).toBe('');
  });
});
