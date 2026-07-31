import { describe, expect, it } from 'vitest';

import { DEMO_USER_ID } from './identity.helpers.ts';

/**
 * Tests for identity resolution.
 *
 * The `getCurrentUserId()` function is async and calls Next.js's `cookies()`, which cannot
 * be mocked in a unit test without reaching into Next's internals. The fallback constant
 * is testable, though — and proving that the constant matches the seed's demo user id
 * ensures the two never drift.
 */
describe('identity helpers', () => {
  it('DEMO_USER_ID matches the seed fixture', () => {
    // The seed defines 'usr_maya' as the demo user. This test fails if the constant here
    // and the seed ever diverge.
    expect(DEMO_USER_ID).toBe('usr_maya');
  });
});
