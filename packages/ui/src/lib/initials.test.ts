import { describe, expect, it } from 'vitest';

import { getInitials } from './initials.ts';

describe('getInitials', () => {
  it('returns first + last initials for multi-word names', () => {
    expect(getInitials('Maya Santos')).toBe('MS');
    expect(getInitials('John Paul Jones')).toBe('JJ');
  });

  it('returns single initial for one-word names', () => {
    expect(getInitials('Maya')).toBe('M');
    expect(getInitials('John')).toBe('J');
  });

  it('returns empty string for empty input', () => {
    expect(getInitials('')).toBe('');
  });

  it('returns empty string for whitespace-only input', () => {
    expect(getInitials('   ')).toBe('');
    expect(getInitials('\t\n')).toBe('');
  });

  it('uppercases the result', () => {
    expect(getInitials('maya santos')).toBe('MS');
    expect(getInitials('john doe')).toBe('JD');
  });

  it('handles multiple spaces between words', () => {
    expect(getInitials('Maya   Santos')).toBe('MS');
  });

  it('trims leading and trailing whitespace', () => {
    expect(getInitials('  Maya Santos  ')).toBe('MS');
  });
});
