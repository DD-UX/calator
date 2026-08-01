import { test } from '@playwright/test';
import { and, desc, eq } from 'drizzle-orm';

import { closeDb, getDb } from '@calator/db/client';
import { bookings, reviews, stays } from '@calator/db/schema';
import { summarizeReviews } from '@calator/db/summarize';
import { BOOKING_STATUS } from '@calator/schemas/constants';
import { addDays, todayIso } from '@calator/schemas/date-range';

/**
 * A finished trip, manufactured, so a spec can write a review the server will accept.
 *
 * WHY THIS ONE FIXTURE REACHES FOR DRIZZLE WHEN EVERY OTHER ONE SPEAKS HTTP. A review is
 * earned by a stay that is OVER: the eligibility rule is a confirmed booking whose
 * check-out is in the past. `POST /api/bookings` refuses a check-in that is not in the
 * future — correctly, that is what a booking is — so there is no sequence of HTTP calls
 * that produces the precondition. The alternative is waiting a day. `apps/e2e` already
 * depends on `@calator/db` for exactly this class of problem: seeding the world is not
 * testing the app, and this writes a row the seed could have written itself.
 *
 * WHY SEATS. The seed leaves the demo user exactly ONE reviewable stay, and the suite
 * needs more than one: a review is unique per (stay, author), so the published path and
 * the held path cannot share a stay. Both browser projects then run the same specs
 * against the same SQLite file, so they cannot share one either. Four claims, four
 * stays — allocated by a pure function of project × purpose rather than by whoever asks
 * first, so a failure names the row it happened on and a rerun lands in the same place.
 *
 * Stays are taken from the END of the id ordering because `firstStay()` hands every other
 * spec the START of it. Booking and conflict are already writing there; there is no
 * reason for the review specs to queue behind them.
 *
 * IDEMPOTENT, DELIBERATELY. It clears whatever the actor previously left on the stay and
 * puts the stay's denormalized summary back to what its remaining rows say — so a second
 * run against a database this suite has already written to starts from the same place as
 * the first. `retries` is 0 and every run re-seeds, so this should never matter; a
 * fixture that only works on a pristine file is one that fails at the least convenient
 * moment and blames the app.
 */

/** The demo actor — the same id `seedSession` puts in the cookie. */
const ACTOR_ID = 'usr_maya';

/** Which half of the stay pool a browser project draws from. */
const PROJECT_LANE: Record<string, number> = { desktop: 0, mobile: 1 };

/** What a claimed stay is FOR — one seat each, because one stay takes one review. */
export const REVIEW_SEAT = { published: 0, held: 1 } as const;

export type ReviewSeatType = keyof typeof REVIEW_SEAT;

const SEATS_PER_LANE = Object.keys(REVIEW_SEAT).length;

/** Two nights, ten days ago: over, and far enough back to be unambiguously over. */
const TRIP_ENDED_DAYS_AGO = 8;
const TRIP_NIGHTS = 2;

export interface ReviewableStayFixtureType {
  id: string;
  slug: string;
  name: string;
}

function seatIndex(seat: ReviewSeatType): number {
  const project = test.info().project.name;
  const lane = PROJECT_LANE[project];

  if (lane === undefined) {
    throw new Error(
      `No review lane for project "${project}" — add it to PROJECT_LANE in fixtures/reviews.ts.`,
    );
  }

  return lane * SEATS_PER_LANE + REVIEW_SEAT[seat];
}

/**
 * Gives the demo user a finished trip at a stay nobody else in this run is reviewing,
 * and hands back the stay.
 */
export async function claimReviewableStay(
  seat: ReviewSeatType,
): Promise<ReviewableStayFixtureType> {
  const index = seatIndex(seat);
  const db = getDb();

  try {
    const pool = await db
      .select({
        id: stays.id,
        slug: stays.slug,
        name: stays.name,
        nightlyPriceCents: stays.nightlyPriceCents,
        cleaningFeeCents: stays.cleaningFeeCents,
      })
      .from(stays)
      .orderBy(desc(stays.id))
      .limit(SEATS_PER_LANE * Object.keys(PROJECT_LANE).length);

    const stay = pool[index];

    if (!stay) {
      throw new Error(
        `The seed has fewer than ${index + 1} stays — cannot claim seat ${index}. Run \`pnpm db:seed\`.`,
      );
    }

    // Anything this actor said here before, undone — including the summary it moved.
    // Recomputed from the rows that are actually left rather than decremented, because a
    // decrement is a second opinion about a number one function already owns.
    await db
      .delete(reviews)
      .where(and(eq(reviews.stayId, stay.id), eq(reviews.authorId, ACTOR_ID)));

    const remaining = await db
      .select({ rating: reviews.rating, status: reviews.status })
      .from(reviews)
      .where(eq(reviews.stayId, stay.id));

    await db.update(stays).set(summarizeReviews(remaining)).where(eq(stays.id, stay.id));

    // The trip itself. Ten days behind us, so it blocks no future window and cannot
    // collide with the availability the booking specs are shopping for.
    const bookingId = `bkg_e2e_review_${index}`;
    const checkOut = addDays(todayIso(), -TRIP_ENDED_DAYS_AGO);
    const subtotalCents = stay.nightlyPriceCents * TRIP_NIGHTS;

    await db.delete(bookings).where(eq(bookings.id, bookingId));
    await db.insert(bookings).values({
      id: bookingId,
      confirmationCode: `E2ERVW${index}`,
      userId: ACTOR_ID,
      stayId: stay.id,
      checkIn: addDays(checkOut, -TRIP_NIGHTS),
      checkOut,
      guests: 2,
      guestName: 'Maya Santos',
      guestEmail: 'maya@example.com',
      subtotalCents,
      cleaningFeeCents: stay.cleaningFeeCents,
      taxesCents: 0,
      totalCents: subtotalCents + stay.cleaningFeeCents,
      status: BOOKING_STATUS.confirmed,
      createdAt: new Date().toISOString(),
    });

    return { id: stay.id, slug: stay.slug, name: stay.name };
  } finally {
    // The worker holds no handle between tests: `getDb()` caches on the module and
    // reconnects on the next call, and a SQLite file this suite's web server also has
    // open is not one to keep a second writer parked on.
    closeDb();
  }
}
