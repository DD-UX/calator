import { describe, expect, it } from 'vitest';

import { BOOKING_STATUS } from './constants.ts';
import {
  checkReviewEligibility,
  REVIEW_INELIGIBILITY,
  ReviewableStaySchema,
} from './reviewable-stay.ts';

const TODAY = '2026-07-31';

function booking(checkOut: string, status = BOOKING_STATUS.confirmed) {
  return { checkOut, status };
}

describe('checkReviewEligibility', () => {
  it('lets someone review a stay they finished', () => {
    const result = checkReviewEligibility(
      { bookings: [booking('2026-07-20')], alreadyReviewed: false },
      TODAY,
    );

    expect(result).toEqual({ eligible: true });
  });

  it('refuses someone who never booked the stay', () => {
    const result = checkReviewEligibility({ bookings: [], alreadyReviewed: false }, TODAY);

    expect(result).toEqual({ eligible: false, reason: REVIEW_INELIGIBILITY.never_booked });
  });

  it('refuses a trip that has not happened yet', () => {
    const result = checkReviewEligibility(
      { bookings: [booking('2026-09-04')], alreadyReviewed: false },
      TODAY,
    );

    expect(result).toEqual({ eligible: false, reason: REVIEW_INELIGIBILITY.stay_not_finished });
  });

  it('refuses on the checkout day itself', () => {
    // The boundary the doc pins: `checkOut < today`, strictly. A guest still in the room
    // is not reviewing having stayed there.
    const result = checkReviewEligibility(
      { bookings: [booking(TODAY)], alreadyReviewed: false },
      TODAY,
    );

    expect(result).toEqual({ eligible: false, reason: REVIEW_INELIGIBILITY.stay_not_finished });
  });

  it('allows the day after checkout', () => {
    const result = checkReviewEligibility(
      { bookings: [booking('2026-07-30')], alreadyReviewed: false },
      TODAY,
    );

    expect(result).toEqual({ eligible: true });
  });

  it('refuses a second review of the same stay', () => {
    const result = checkReviewEligibility(
      { bookings: [booking('2026-07-20')], alreadyReviewed: true },
      TODAY,
    );

    expect(result).toEqual({ eligible: false, reason: REVIEW_INELIGIBILITY.already_reviewed });
  });

  it('reports already-reviewed ahead of every other reason', () => {
    // Someone who reviewed a place and then booked it again should be told the truth that
    // is actually about them, not that their upcoming trip has not happened.
    const result = checkReviewEligibility(
      { bookings: [booking('2026-09-04')], alreadyReviewed: true },
      TODAY,
    );

    expect(result).toEqual({ eligible: false, reason: REVIEW_INELIGIBILITY.already_reviewed });
  });

  it('earns the review from ONE finished trip among several', () => {
    // A returning guest with a past stay and a future one has stayed. Reading only the
    // most recent booking would answer "not finished" and silently strand them.
    const result = checkReviewEligibility(
      { bookings: [booking('2026-09-04'), booking('2026-03-11')], alreadyReviewed: false },
      TODAY,
    );

    expect(result).toEqual({ eligible: true });
  });

  it('does not count a booking that is not confirmed', () => {
    const result = checkReviewEligibility(
      {
        bookings: [booking('2026-07-20', 'cancelled' as typeof BOOKING_STATUS.confirmed)],
        alreadyReviewed: false,
      },
      TODAY,
    );

    expect(result).toEqual({ eligible: false, reason: REVIEW_INELIGIBILITY.stay_not_finished });
  });
});

describe('ReviewableStaySchema', () => {
  it('parses a feed entry', () => {
    const result = ReviewableStaySchema.safeParse({
      bookingId: 'bkg_1',
      checkIn: '2026-03-04',
      checkOut: '2026-03-11',
      stay: {
        id: 'stay_alfama-tile-house',
        slug: 'alfama-tile-house',
        name: 'Alfama Tile House',
        type: 'apartment',
        city: 'Lisbon',
        country: 'Portugal',
        images: ['https://picsum.photos/seed/alfama/1200/800'],
      },
    });

    expect(result.success).toBe(true);
  });

  it('rejects a stay carried in full instead of as a ref', () => {
    // The ref exists so personal records stay small on the wire. A parse that accepted
    // the whole stay would let the endpoint quietly ship six unused fields per row.
    const result = ReviewableStaySchema.safeParse({
      bookingId: 'bkg_1',
      checkIn: '2026-03-04',
      checkOut: 'not-a-date',
      stay: null,
    });

    expect(result.success).toBe(false);
  });
});
