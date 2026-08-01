import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import type { ReviewableStaysResponseType } from '@calator/schemas/api';
import { bookings, reviews, stays } from '@calator/db/schema';
import { todayIso } from '@calator/schemas/date-range';

import { getDbWithForeignKeys } from '~/server/db.helpers.ts';
import { getCurrentUserId } from '~/server/identity.helpers.ts';
import { buildReviewableStays } from '~/server/reviewable-stays.helpers.ts';
import { withRoute } from '~/server/route.helpers.ts';
import { STAY_REF_COLUMNS } from '~/server/stay-ref.helpers.ts';

/**
 * GET /api/users/me/reviewable-stays — the stays this user has earned a review of.
 *
 * The feed behind the "To review" tab, and the reason the details page has no review form:
 * a review is something you earn by staying, so the app has to be able to say which stays
 * those are before it can offer the form anywhere.
 *
 * THE ELIGIBILITY RULE IS NOT IN THIS SQL, deliberately. The query fetches facts — every
 * booking the user holds, and which stays they have already reviewed — and
 * `buildReviewableStays` renders the verdict, calling the same `checkReviewEligibility`
 * that `POST /api/stays/[slug]/reviews` calls to decide whether to accept. Half a rule in
 * a WHERE clause and half in a handler is how a feed starts offering cards that the write
 * endpoint refuses.
 *
 * Two queries rather than a LEFT JOIN: the second one asks a different question (which
 * stays has this person reviewed) whose answer is a set, and joining it onto the bookings
 * would multiply rows to be de-duplicated afterwards anyway.
 */
export const GET = withRoute(
  'GET /api/users/me/reviewable-stays',
  async (): Promise<NextResponse> => {
    const userId = await getCurrentUserId();
    const db = await getDbWithForeignKeys();

    const candidateRows = await db
      .select({
        bookingId: bookings.id,
        checkIn: bookings.checkIn,
        checkOut: bookings.checkOut,
        status: bookings.status,
        stay: STAY_REF_COLUMNS,
      })
      .from(bookings)
      .innerJoin(stays, eq(bookings.stayId, stays.id))
      .where(eq(bookings.userId, userId));

    // Every status counts as "already reviewed", flagged included. A held review still
    // occupies the one review this author gets for this stay, and offering the card again
    // would invite them to write a second one that the endpoint would refuse.
    const reviewedRows = await db
      .select({ stayId: reviews.stayId })
      .from(reviews)
      .where(eq(reviews.authorId, userId));

    const reviewedStayIds = new Set(reviewedRows.map((row) => row.stayId));

    return NextResponse.json({
      items: buildReviewableStays(candidateRows, reviewedStayIds, todayIso()),
    } satisfies ReviewableStaysResponseType);
  },
);
