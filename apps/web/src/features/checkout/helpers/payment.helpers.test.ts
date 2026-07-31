import { describe, expect, it } from 'vitest';

import { MAGIC_DECLINE_CARD } from '../constants/payment.constants.ts';
import { isDeclineCard, normalizeCardNumber } from './payment.helpers.ts';

// WHY: Prevents regression where the decline check would fail for formatted input.
describe('normalizeCardNumber', () => {
  it('removes spaces from a formatted card number', () => {
    expect(normalizeCardNumber('4000 0000 0000 0002')).toBe('4000000000000002');
  });

  it('removes all non-digit characters', () => {
    expect(normalizeCardNumber('4000-0000-0000-0002')).toBe('4000000000000002');
    expect(normalizeCardNumber('4000.0000.0000.0002')).toBe('4000000000000002');
  });

  it('returns the input unchanged when already normalized', () => {
    expect(normalizeCardNumber('4000000000000002')).toBe('4000000000000002');
  });

  it('handles empty string', () => {
    expect(normalizeCardNumber('')).toBe('');
  });
});

// WHY: Ensures the decline card is detected regardless of formatting.
describe('isDeclineCard', () => {
  it('returns true for the magic decline card without spaces', () => {
    expect(isDeclineCard(MAGIC_DECLINE_CARD)).toBe(true);
  });

  it('returns true for the magic decline card with spaces', () => {
    expect(isDeclineCard('4000 0000 0000 0002')).toBe(true);
  });

  it('returns true for the magic decline card with dashes', () => {
    expect(isDeclineCard('4000-0000-0000-0002')).toBe(true);
  });

  it('returns false for any other card number', () => {
    expect(isDeclineCard('4242424242424242')).toBe(false);
    expect(isDeclineCard('5555 5555 5555 4444')).toBe(false);
  });

  it('returns false for empty string', () => {
    expect(isDeclineCard('')).toBe(false);
  });
});
