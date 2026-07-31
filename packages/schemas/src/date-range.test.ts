import { describe, expect, it } from 'vitest';

import {
  addDays,
  DateRangeSchema,
  IsoDateSchema,
  isRangeAvailable,
  nightsBetween,
  rangesOverlap,
} from './date-range.ts';

/**
 * These tests are all edges. The middle of a date range has never caused a bug; the
 * endpoints have caused all of them.
 */

describe('IsoDateSchema', () => {
  it('accepts a real date', () => {
    expect(IsoDateSchema.safeParse('2025-03-09').success).toBe(true);
  });

  it.each(['2025-3-9', '09-03-2025', '2025-03-09T00:00:00Z', 'yesterday', ''])(
    'rejects %o',
    (value) => {
      expect(IsoDateSchema.safeParse(value).success).toBe(false);
    },
  );

  it('rejects a well-formed date that does not exist', () => {
    // Date.parse silently rolls this into March; the round-trip guard catches it.
    expect(IsoDateSchema.safeParse('2025-02-31').success).toBe(false);
  });

  it('accepts a leap day in a leap year and rejects it otherwise', () => {
    expect(IsoDateSchema.safeParse('2024-02-29').success).toBe(true);
    expect(IsoDateSchema.safeParse('2025-02-29').success).toBe(false);
  });
});

describe('DateRangeSchema', () => {
  it('requires the end to be after the start', () => {
    expect(DateRangeSchema.safeParse({ start: '2025-03-01', end: '2025-03-05' }).success).toBe(
      true,
    );
    expect(DateRangeSchema.safeParse({ start: '2025-03-05', end: '2025-03-05' }).success).toBe(
      false,
    );
    expect(DateRangeSchema.safeParse({ start: '2025-03-06', end: '2025-03-05' }).success).toBe(
      false,
    );
  });
});

describe('rangesOverlap — half-open [start, end)', () => {
  const march1to5 = { start: '2025-03-01', end: '2025-03-05' };

  it('does NOT overlap a range that starts on its end date', () => {
    // The whole point of half-open: check-out day is not a night.
    expect(rangesOverlap(march1to5, { start: '2025-03-05', end: '2025-03-09' })).toBe(false);
  });

  it('does NOT overlap a range that ends on its start date', () => {
    expect(rangesOverlap(march1to5, { start: '2025-02-25', end: '2025-03-01' })).toBe(false);
  });

  it('overlaps when a single night is shared', () => {
    expect(rangesOverlap(march1to5, { start: '2025-03-04', end: '2025-03-06' })).toBe(true);
  });

  it('overlaps when one range contains the other, in either direction', () => {
    expect(rangesOverlap(march1to5, { start: '2025-03-02', end: '2025-03-03' })).toBe(true);
    expect(rangesOverlap(march1to5, { start: '2025-02-01', end: '2025-04-01' })).toBe(true);
  });

  it('is symmetric', () => {
    const other = { start: '2025-03-04', end: '2025-03-06' };
    expect(rangesOverlap(march1to5, other)).toBe(rangesOverlap(other, march1to5));
  });

  it('does not overlap a disjoint range', () => {
    expect(rangesOverlap(march1to5, { start: '2025-06-01', end: '2025-06-04' })).toBe(false);
  });
});

describe('nightsBetween', () => {
  it('counts nights, not days', () => {
    expect(nightsBetween('2025-03-01', '2025-03-05')).toBe(4);
    expect(nightsBetween('2025-03-01', '2025-03-02')).toBe(1);
  });

  it('crosses months and years', () => {
    expect(nightsBetween('2025-01-30', '2025-02-02')).toBe(3);
    expect(nightsBetween('2024-12-30', '2025-01-02')).toBe(3);
  });

  it('crosses a leap day', () => {
    expect(nightsBetween('2024-02-28', '2024-03-01')).toBe(2);
  });

  /**
   * The one that matters: DST shifts a local day to 23 or 25 hours. Anchoring at UTC
   * is what keeps a European March booking from silently losing or gaining a night.
   */
  it('is unaffected by daylight saving transitions', () => {
    expect(nightsBetween('2025-03-29', '2025-03-31')).toBe(2);
    expect(nightsBetween('2025-10-25', '2025-10-27')).toBe(2);
  });
});

describe('addDays', () => {
  it('rolls over months and years', () => {
    expect(addDays('2025-01-30', 3)).toBe('2025-02-02');
    expect(addDays('2024-12-31', 1)).toBe('2025-01-01');
  });

  it('goes backwards', () => {
    expect(addDays('2025-03-01', -1)).toBe('2025-02-28');
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
  });
});

describe('isRangeAvailable', () => {
  const blocked = [
    { start: '2025-03-10', end: '2025-03-14' },
    { start: '2025-04-01', end: '2025-04-03' },
  ];

  it('is available when nothing is blocked', () => {
    expect(isRangeAvailable({ start: '2025-03-01', end: '2025-03-05' }, [])).toBe(true);
  });

  it('is available in the gap between two blocked ranges', () => {
    expect(isRangeAvailable({ start: '2025-03-14', end: '2025-04-01' }, blocked)).toBe(true);
  });

  it('is unavailable when it touches any blocked night', () => {
    expect(isRangeAvailable({ start: '2025-03-13', end: '2025-03-16' }, blocked)).toBe(false);
    expect(isRangeAvailable({ start: '2025-03-30', end: '2025-04-02' }, blocked)).toBe(false);
  });
});
