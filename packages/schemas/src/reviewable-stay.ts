import { z } from 'zod';

import type { BookingStatusType } from './constants.ts';
import type { IsoDateType } from './date-range.ts';
import { BookingSchema } from './booking.ts';
import { BOOKING_STATUS } from './constants.ts';
import { StayRefSchema } from './stay.ts';

/**
 * A review is earned by staying — the binding product rule of this round.
 *
 * That rule is asked twice, and the two askings must never diverge. The "To review" feed
 * asks it of every booking the user has, to decide what to offer; `POST` asks it of one
 * booking, to decide whether to accept. A feed that offered a stay the endpoint then
 * refused — or, far worse, an endpoint that accepted a stay the feed would never have
 * offered — is the same bug wearing two faces. So the rule lives here, once, pure, and
 * both callers run it rather than restating it.
 *
 * It is NOT in the SQL. The query's job is to fetch the user's bookings and whether each
 * stay already carries a review by them; the verdict is this function's. Expressing half
 * the rule in a WHERE clause is how the two askings start to drift.
 */

/**
 * Why a stay cannot be reviewed. A typed reason rather than a bare `false`, because the
 * 403 has to say something true to a human: "you haven't stayed here" and "you already
 * reviewed this" are different situations and a single "not allowed" serves neither.
 */
export const REVIEW_INELIGIBILITY = {
  never_booked: 'never_booked',
  stay_not_finished: 'stay_not_finished',
  already_reviewed: 'already_reviewed',
} as const;

export const ReviewIneligibilitySchema = z.enum(Object.values(REVIEW_INELIGIBILITY));
export type ReviewIneligibilityType = z.infer<typeof ReviewIneligibilitySchema>;

/** What the rule needs to know about a user's history with one stay. */
export interface ReviewEligibilityInput {
  /**
   * Every booking this user holds for the stay — plural on purpose. Someone can return
   * to a place, and a single "their booking" would have to pick one and be wrong about
   * the other. One finished stay anywhere in the list earns the review.
   */
  bookings: readonly { checkOut: IsoDateType; status: BookingStatusType }[];
  alreadyReviewed: boolean;
}

export type ReviewEligibilityType =
  { eligible: true } | { eligible: false; reason: ReviewIneligibilityType };

/**
 * `checkOut < today`, strictly.
 *
 * Ranges are half-open `[checkIn, checkOut)`, so the checkout day is a boundary and not a
 * night — by that reading the stay is over the morning you leave, and `<=` would be
 * defensible. The stricter line is the deliberate one: a review written from the doorway
 * of a room you are still standing in is not a review of having stayed there. The guest
 * waits until the day after checkout, which costs them nothing and costs the host a
 * category of review nobody wants.
 */
export function checkReviewEligibility(
  input: ReviewEligibilityInput,
  today: IsoDateType,
): ReviewEligibilityType {
  if (input.alreadyReviewed) {
    // Checked FIRST. Someone who has already reviewed a stay they are now booking again
    // should be told they already reviewed it, not that their new trip has not happened.
    return { eligible: false, reason: REVIEW_INELIGIBILITY.already_reviewed };
  }

  if (input.bookings.length === 0) {
    return { eligible: false, reason: REVIEW_INELIGIBILITY.never_booked };
  }

  const stayed = input.bookings.some(
    (booking) => booking.status === BOOKING_STATUS.confirmed && booking.checkOut < today,
  );

  return stayed
    ? { eligible: true }
    : { eligible: false, reason: REVIEW_INELIGIBILITY.stay_not_finished };
}

/**
 * One entry in the "To review" feed: the finished stay, plus the dates that earned it.
 *
 * Keyed by BOOKING and not by stay, because the card says "you stayed here in March" and
 * that sentence needs a specific trip. The endpoint collapses repeat visits to the most
 * recent qualifying one — a user who returned three times is owed one review, not three.
 */
export const ReviewableStaySchema = z.object({
  bookingId: BookingSchema.shape.id,
  checkIn: BookingSchema.shape.checkIn,
  checkOut: BookingSchema.shape.checkOut,
  stay: StayRefSchema,
});

export type ReviewableStayModel = z.infer<typeof ReviewableStaySchema>;
