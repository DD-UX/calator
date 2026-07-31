import { describe, expect, it } from 'vitest';

import { DISABLED_CUSTOM, DISABLED_NATIVE } from './disabled.ts';

/**
 * DISABLED_NATIVE and DISABLED_CUSTOM express the same visual contract, differing
 * only in selector syntax (:disabled vs [data-disabled]).
 *
 * This test ensures the two are kept in lockstep: a change to one that is not
 * mirrored in the other fails CI.
 */
describe('disabled constants', () => {
  it('DISABLED_NATIVE and DISABLED_CUSTOM express the same visual contract', () => {
    const nativeClasses = DISABLED_NATIVE.replace(/disabled:/g, '')
      .split(' ')
      .sort();
    const customClasses = DISABLED_CUSTOM.replace(/data-\[disabled\]:/g, '')
      .split(' ')
      .sort();

    expect(nativeClasses).toEqual(customClasses);
  });

  it('both constants include the core disabled properties', () => {
    const requiredProperties = [
      'bg-surface-sunken',
      'text-ink-muted',
      'cursor-not-allowed',
      'shadow-none',
      'hover:bg-surface-sunken',
      'hover:text-ink-muted',
      'hover:scale-100',
    ];

    for (const property of requiredProperties) {
      expect(DISABLED_NATIVE).toContain(property);
      expect(DISABLED_CUSTOM).toContain(property);
    }
  });
});
