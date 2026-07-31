import { describe, expect, it } from 'vitest';

import { STAY_TYPE } from '@calator/schemas/constants';

import { formatStayType } from './format.helpers.ts';

// WHY: Formatting is a pure function that maps domain values to display strings.
// These tests ensure the mapping stays correct across all stay types.

describe('formatStayType', () => {
  it('formats hotel type', () => {
    expect(formatStayType(STAY_TYPE.hotel)).toBe('Hotel');
  });

  it('formats apartment type', () => {
    expect(formatStayType(STAY_TYPE.apartment)).toBe('Apartment');
  });

  it('formats cabin type', () => {
    expect(formatStayType(STAY_TYPE.cabin)).toBe('Cabin');
  });

  it('formats unique type', () => {
    expect(formatStayType(STAY_TYPE.unique)).toBe('Unique Stay');
  });
});
