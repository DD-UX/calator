import { describe, expect, it } from 'vitest';

import type { StayRefModel } from '@calator/schemas/stay';
import { BOOKING_STATUS } from '@calator/schemas/constants';

import type { ReviewableCandidateType } from './reviewable-stays.helpers.ts';
import { buildReviewableStays } from './reviewable-stays.helpers.ts';

const TODAY = '2026-07-31';

function stayRef(id: string): StayRefModel {
  return {
    id,
    slug: id.replace('stay_', ''),
    name: id,
    type: 'cabin',
    city: 'Braşov',
    country: 'Romania',
    images: ['https://picsum.photos/seed/x/1200/800'],
  };
}

function candidate(
  bookingId: string,
  stayId: string,
  checkOut: string,
  status = BOOKING_STATUS.confirmed,
): ReviewableCandidateType {
  return { bookingId, checkIn: '2026-01-01', checkOut, status, stay: stayRef(stayId) };
}

describe('buildReviewableStays', () => {
  it('offers a finished stay that has not been reviewed', () => {
    const result = buildReviewableStays(
      [candidate('bkg_1', 'stay_a', '2026-06-10')],
      new Set(),
      TODAY,
    );

    expect(result).toHaveLength(1);
    expect(result[0]?.bookingId).toBe('bkg_1');
    expect(result[0]?.stay.id).toBe('stay_a');
  });

  it('drops a stay the user already reviewed', () => {
    const result = buildReviewableStays(
      [candidate('bkg_1', 'stay_a', '2026-06-10')],
      new Set(['stay_a']),
      TODAY,
    );

    expect(result).toEqual([]);
  });

  it('drops a trip that has not happened yet', () => {
    const result = buildReviewableStays(
      [candidate('bkg_1', 'stay_a', '2026-09-04')],
      new Set(),
      TODAY,
    );

    expect(result).toEqual([]);
  });

  it('offers ONE card for a stay visited three times', () => {
    // A review belongs to the place, not the trip — `reviews` is unique on (stay, author).
    // Three cards would mean two of them are refused the moment the third is used.
    const result = buildReviewableStays(
      [
        candidate('bkg_1', 'stay_a', '2026-02-10'),
        candidate('bkg_2', 'stay_a', '2026-05-20'),
        candidate('bkg_3', 'stay_a', '2026-06-30'),
      ],
      new Set(),
      TODAY,
    );

    expect(result).toHaveLength(1);
  });

  it('carries the most recently finished trip on that one card', () => {
    // The card says "you stayed here in June", so it has to be the June trip.
    const result = buildReviewableStays(
      [
        candidate('bkg_1', 'stay_a', '2026-02-10'),
        candidate('bkg_3', 'stay_a', '2026-06-30'),
        candidate('bkg_2', 'stay_a', '2026-05-20'),
      ],
      new Set(),
      TODAY,
    );

    expect(result[0]?.bookingId).toBe('bkg_3');
  });

  it('ignores a future trip when picking which visit to show', () => {
    // The eligible-by-past-visit case with an upcoming return booking. Naively taking the
    // latest booking would put a trip that has not happened on the card.
    const result = buildReviewableStays(
      [
        candidate('bkg_past', 'stay_a', '2026-06-30'),
        candidate('bkg_future', 'stay_a', '2026-12-01'),
      ],
      new Set(),
      TODAY,
    );

    expect(result).toHaveLength(1);
    expect(result[0]?.bookingId).toBe('bkg_past');
  });

  it('sorts stays by most recently finished first', () => {
    const result = buildReviewableStays(
      [
        candidate('bkg_1', 'stay_a', '2026-02-10'),
        candidate('bkg_2', 'stay_b', '2026-07-01'),
        candidate('bkg_3', 'stay_c', '2026-04-15'),
      ],
      new Set(),
      TODAY,
    );

    expect(result.map((entry) => entry.stay.id)).toEqual(['stay_b', 'stay_c', 'stay_a']);
  });

  it('does not count a booking that is not confirmed', () => {
    const result = buildReviewableStays(
      [candidate('bkg_1', 'stay_a', '2026-06-10', 'cancelled' as typeof BOOKING_STATUS.confirmed)],
      new Set(),
      TODAY,
    );

    expect(result).toEqual([]);
  });

  it('is empty for a user with no bookings', () => {
    expect(buildReviewableStays([], new Set(), TODAY)).toEqual([]);
  });
});
