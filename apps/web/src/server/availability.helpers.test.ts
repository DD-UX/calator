import { describe, expect, it } from 'vitest';

import { BOOKING_STATUS } from '@calator/schemas/constants';

import {
  BLOCKING_BOOKING_STATUS,
  toBlockedRanges,
  toBlockedRangesByStay,
} from './availability.helpers.ts';

/**
 * These tests pin a fact rather than an implementation: a stay's calendar is held by
 * owner blackouts AND sold nights. Search, the calendar endpoint and the booking write
 * each used to answer that question their own way, and search answered it wrong — it
 * advertised nights that checkout then refused. If someone drops one of the two sources
 * here, three endpoints break at once and these tests are what says so.
 */

function blackout(stayId: string, startDate: string, endDate: string) {
  return { id: `blk_${stayId}_${startDate}`, stayId, startDate, endDate };
}

function booking(stayId: string, checkIn: string, checkOut: string) {
  return { id: `bkg_${stayId}_${checkIn}`, stayId, checkIn, checkOut };
}

describe('BLOCKING_BOOKING_STATUS', () => {
  it('is the confirmed status — a cancelled booking releases its nights', () => {
    expect(BLOCKING_BOOKING_STATUS).toBe(BOOKING_STATUS.confirmed);
  });
});

describe('toBlockedRanges', () => {
  it('folds both sources into one flat range list', () => {
    const ranges = toBlockedRanges({
      blackouts: [blackout('stay_a', '2026-08-01', '2026-08-03')],
      bookings: [booking('stay_a', '2026-09-10', '2026-09-12')],
    });

    expect(ranges).toEqual([
      { start: '2026-08-01', end: '2026-08-03' },
      { start: '2026-09-10', end: '2026-09-12' },
    ]);
  });

  it('maps a booking by its check-in/check-out, not by any blackout naming', () => {
    const [range] = toBlockedRanges({
      blackouts: [],
      bookings: [booking('stay_a', '2026-10-01', '2026-10-05')],
    });

    expect(range).toEqual({ start: '2026-10-01', end: '2026-10-05' });
  });

  it('returns an empty list when nothing holds the calendar', () => {
    expect(toBlockedRanges({ blackouts: [], bookings: [] })).toEqual([]);
  });

  it('keeps duplicate cover rather than merging it — overlap is a boolean', () => {
    const ranges = toBlockedRanges({
      blackouts: [blackout('stay_a', '2026-08-01', '2026-08-10')],
      bookings: [booking('stay_a', '2026-08-02', '2026-08-04')],
    });

    expect(ranges).toHaveLength(2);
  });
});

describe('toBlockedRangesByStay', () => {
  it('groups both sources under the stay that owns them', () => {
    const byStay = toBlockedRangesByStay({
      blackouts: [blackout('stay_a', '2026-08-01', '2026-08-03')],
      bookings: [
        booking('stay_a', '2026-09-10', '2026-09-12'),
        booking('stay_b', '2026-09-01', '2026-09-02'),
      ],
    });

    expect(byStay.get('stay_a')).toEqual([
      { start: '2026-08-01', end: '2026-08-03' },
      { start: '2026-09-10', end: '2026-09-12' },
    ]);
    expect(byStay.get('stay_b')).toEqual([{ start: '2026-09-01', end: '2026-09-02' }]);
  });

  it('omits stays with nothing against them — a miss means available, not unknown', () => {
    const byStay = toBlockedRangesByStay({
      blackouts: [blackout('stay_a', '2026-08-01', '2026-08-03')],
      bookings: [],
    });

    expect(byStay.has('stay_b')).toBe(false);
    expect(byStay.get('stay_b') ?? []).toEqual([]);
  });

  it('does not let one stay inherit the ranges of another', () => {
    const byStay = toBlockedRangesByStay({
      blackouts: [blackout('stay_a', '2026-08-01', '2026-08-03')],
      bookings: [booking('stay_b', '2026-08-01', '2026-08-03')],
    });

    expect(byStay.get('stay_a')).toHaveLength(1);
    expect(byStay.get('stay_b')).toHaveLength(1);
  });
});
