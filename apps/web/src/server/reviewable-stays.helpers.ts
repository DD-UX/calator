import type { BookingStatusType } from '@calator/schemas/constants';
import type { IsoDateType } from '@calator/schemas/date-range';
import type { ReviewableStayModel } from '@calator/schemas/reviewable-stay';
import type { StayRefModel } from '@calator/schemas/stay';
import { BOOKING_STATUS } from '@calator/schemas/constants';
import { checkReviewEligibility } from '@calator/schemas/reviewable-stay';

/** One joined row as the endpoint's query hands it over. */
export interface ReviewableCandidateType {
  bookingId: ReviewableStayModel['bookingId'];
  checkIn: IsoDateType;
  checkOut: IsoDateType;
  status: BookingStatusType;
  stay: StayRefModel;
}

/**
 * Turn every booking a user holds into the list of stays that owe them a review.
 *
 * Pure, and separate from the route, because this is where the interesting decisions are
 * and a decision inside a route handler can only be tested by standing up a database.
 *
 * TWO THINGS COLLAPSE HERE, both keyed on the stay rather than the booking:
 *
 * A returning guest has several bookings for one place, and a review belongs to the place,
 * not the trip — `reviews` is unique on (stay, author) and nothing else. So the bookings
 * are grouped first and the rule is asked once per stay. Asking it per booking would offer
 * someone three cards for a cabin they visited three times, and accept exactly one of them.
 *
 * The card that survives is the MOST RECENTLY FINISHED qualifying trip, because the card
 * says "you stayed here in March" and the freshest visit is the one being reviewed.
 */
export function buildReviewableStays(
  candidates: readonly ReviewableCandidateType[],
  reviewedStayIds: ReadonlySet<StayRefModel['id']>,
  today: IsoDateType,
): ReviewableStayModel[] {
  const byStay = new Map<StayRefModel['id'], ReviewableCandidateType[]>();

  for (const candidate of candidates) {
    const group = byStay.get(candidate.stay.id);
    if (group) group.push(candidate);
    else byStay.set(candidate.stay.id, [candidate]);
  }

  const reviewable: ReviewableStayModel[] = [];

  for (const [stayId, group] of byStay) {
    const verdict = checkReviewEligibility(
      { bookings: group, alreadyReviewed: reviewedStayIds.has(stayId) },
      today,
    );

    if (!verdict.eligible) continue;

    // The rule already said one of these qualifies, so the reduce cannot come up empty —
    // but it is re-stated rather than assumed, because "eligible" and "which trip" are two
    // questions and only the first one has been answered.
    const finished = group.filter(
      (candidate) => candidate.status === BOOKING_STATUS.confirmed && candidate.checkOut < today,
    );

    const mostRecent = finished.reduce<ReviewableCandidateType | undefined>(
      (latest, candidate) =>
        latest === undefined || candidate.checkOut > latest.checkOut ? candidate : latest,
      undefined,
    );

    if (mostRecent === undefined) continue;

    reviewable.push({
      bookingId: mostRecent.bookingId,
      checkIn: mostRecent.checkIn,
      checkOut: mostRecent.checkOut,
      stay: mostRecent.stay,
    });
  }

  // Freshest memory first — the trip you just got back from is the one you can still
  // describe. `localeCompare` is not needed: ISO dates sort correctly as plain strings,
  // which is most of why they are stored as strings.
  return reviewable.sort((a, b) =>
    a.checkOut < b.checkOut ? 1 : a.checkOut > b.checkOut ? -1 : 0,
  );
}
