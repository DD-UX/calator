import { isRangeAvailable, type DateRangeType, type IsoDateType } from '@calator/schemas/date-range';
import { describe, expect, it } from 'vitest';

import { summarizeReviews } from '../summarize.ts';
import { buildSeedData, seedToday } from './seed.ts';

/**
 * The seed is fixture data, so the temptation is to trust it. These tests exist because
 * the app is *demoed* from it: a stay whose star rating disagrees with its own reviews,
 * or a "book now" that lands on a blocked night, is a bug the reviewer finds before the
 * code does.
 *
 * The anchor is fixed rather than `todayIso()`. A suite that depends on the wall clock
 * fails once, at midnight UTC, on someone else's machine.
 */
const ANCHOR = '2026-03-15' as IsoDateType;

const data = buildSeedData(ANCHOR);

function idsOf(rows: readonly { id?: string | undefined }[]): string[] {
  return rows.map((row) => row.id ?? '');
}

function duplicatesIn(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) duplicates.add(value);
    seen.add(value);
  }
  return [...duplicates];
}

function groupBy<T>(rows: readonly T[], key: (row: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const bucket = groups.get(key(row));
    if (bucket) bucket.push(row);
    else groups.set(key(row), [row]);
  }
  return groups;
}

describe('buildSeedData — determinism', () => {
  it('produces byte-identical rows for the same anchor', () => {
    // Serialised rather than deep-equalled: this asserts key ORDER too, which is what
    // makes "the same data" true of the JSON columns as well as the scalar ones.
    expect(JSON.stringify(buildSeedData(ANCHOR))).toBe(JSON.stringify(buildSeedData(ANCHOR)));
  });

  it('does not carry RNG state between calls', () => {
    // The whole point of constructing the generator inside `buildSeedData`. If the RNG
    // lived at module scope, the second call would produce different rows and the
    // failure would only show up on a re-seed.
    const first = buildSeedData(ANCHOR);
    buildSeedData('2020-01-01' as IsoDateType);
    const third = buildSeedData(ANCHOR);

    expect(JSON.stringify(third)).toBe(JSON.stringify(first));
  });

  it('shifts the dates when the anchor moves but keeps the shape', () => {
    const other = buildSeedData('2026-09-01' as IsoDateType);

    expect(other.stays.length).toBe(data.stays.length);
    expect(other.reviews.length).toBe(data.reviews.length);
    expect(idsOf(other.stays)).toEqual(idsOf(data.stays));
    // Same rows, different calendar — so the fixture is anchored, not hard-coded.
    expect(other.bookings[0]?.checkIn).not.toBe(data.bookings[0]?.checkIn);
  });
});

describe('seedToday', () => {
  it('rejects an override that is not an ISO date', () => {
    const previous = process.env['CALATOR_SEED_TODAY'];
    process.env['CALATOR_SEED_TODAY'] = 'next tuesday';

    try {
      // Failing loudly beats silently seeding relative to `Invalid Date`, which produces
      // a database full of `NaN` day offsets and no clue why.
      expect(() => seedToday()).toThrow(/ISO date/);
    } finally {
      if (previous === undefined) delete process.env['CALATOR_SEED_TODAY'];
      else process.env['CALATOR_SEED_TODAY'] = previous;
    }
  });
});

describe('buildSeedData — identity', () => {
  it('gives every row a unique primary key', () => {
    expect(duplicatesIn(idsOf(data.users))).toEqual([]);
    expect(duplicatesIn(idsOf(data.stays))).toEqual([]);
    expect(duplicatesIn(idsOf(data.reviews))).toEqual([]);
    expect(duplicatesIn(idsOf(data.guestReviews))).toEqual([]);
    expect(duplicatesIn(idsOf(data.blockedDates))).toEqual([]);
    expect(duplicatesIn(idsOf(data.bookings))).toEqual([]);
  });

  it('keeps slugs and confirmation codes unique', () => {
    // Both are UNIQUE in the schema, so a collision is an insert failure rather than a
    // subtle bug — but it fails during `pnpm db:setup`, which is a bad first impression.
    expect(duplicatesIn(data.stays.map((stay) => stay.slug))).toEqual([]);
    expect(duplicatesIn(data.bookings.map((booking) => booking.confirmationCode))).toEqual([]);
  });

  it('keeps one favorite per user and stay', () => {
    const keys = data.favorites.map((favorite) => `${favorite.userId}:${favorite.stayId}`);
    expect(duplicatesIn(keys)).toEqual([]);
  });

  it('never lets an author review the same stay twice', () => {
    for (const [stayId, reviews] of groupBy(data.reviews, (review) => review.stayId)) {
      const authors = reviews.filter((review) => review.status === 'published').map((r) => r.authorId);
      expect(duplicatesIn(authors), `stay ${stayId}`).toEqual([]);
    }
  });
});

describe('buildSeedData — referential integrity', () => {
  it('points every foreign key at a row that exists', () => {
    const userIds = new Set(idsOf(data.users));
    const stayIds = new Set(idsOf(data.stays));

    // Foreign keys are a per-connection pragma in SQLite, so an orphan can insert
    // cleanly and only surface later as a join that returns nothing.
    for (const review of data.reviews) {
      expect(stayIds.has(review.stayId), review.id).toBe(true);
      expect(userIds.has(review.authorId), review.id).toBe(true);
    }
    for (const guestReview of data.guestReviews) {
      expect(stayIds.has(guestReview.stayId), guestReview.id).toBe(true);
      expect(userIds.has(guestReview.userId), guestReview.id).toBe(true);
    }
    for (const blocked of data.blockedDates) expect(stayIds.has(blocked.stayId)).toBe(true);
    for (const summary of data.staySummaries) expect(stayIds.has(summary.stayId)).toBe(true);
    for (const favorite of data.favorites) {
      expect(userIds.has(favorite.userId)).toBe(true);
      expect(stayIds.has(favorite.stayId)).toBe(true);
    }
    for (const booking of data.bookings) {
      expect(userIds.has(booking.userId), booking.id).toBe(true);
      expect(stayIds.has(booking.stayId), booking.id).toBe(true);
    }
  });

  it('gives every stay exactly one summary', () => {
    expect(data.staySummaries.length).toBe(data.stays.length);
    expect(duplicatesIn(data.staySummaries.map((summary) => summary.stayId))).toEqual([]);
  });
});

describe('buildSeedData — the numbers agree with themselves', () => {
  it('matches each stay\u2019s denormalized rating to its own reviews', () => {
    const reviewsByStay = groupBy(data.reviews, (review) => review.stayId);

    for (const stay of data.stays) {
      const expected = summarizeReviews(reviewsByStay.get(stay.id ?? '') ?? []);
      expect({ avgRating: stay.avgRating, reviewCount: stay.reviewCount }, stay.slug).toEqual(expected);
    }
  });

  it('makes every booking total add up', () => {
    for (const booking of data.bookings) {
      // The same invariant the `bookings_total_adds_up` CHECK enforces. Asserting it
      // here too means a broken price shows as a named test rather than a SQLite error.
      expect(booking.totalCents, booking.id).toBe(
        booking.subtotalCents + booking.cleaningFeeCents + booking.taxesCents,
      );
    }
  });

  it('books no more guests than a stay holds', () => {
    const maxGuests = new Map(data.stays.map((stay) => [stay.id ?? '', stay.maxGuests]));

    for (const booking of data.bookings) {
      expect(booking.guests, booking.id).toBeGreaterThan(0);
      expect(booking.guests, booking.id).toBeLessThanOrEqual(maxGuests.get(booking.stayId) ?? 0);
    }
  });
});

describe('buildSeedData — the calendar is consistent', () => {
  it('orders every range check-in before check-out', () => {
    for (const booking of data.bookings) expect(booking.checkIn < booking.checkOut, booking.id).toBe(true);
    for (const blocked of data.blockedDates) expect(blocked.startDate < blocked.endDate).toBe(true);
  });

  it('never overlaps two blocked ranges on the same stay', () => {
    for (const [stayId, blocks] of groupBy(data.blockedDates, (blocked) => blocked.stayId)) {
      const ranges: DateRangeType[] = blocks.map((b) => ({
        start: b.startDate as IsoDateType,
        end: b.endDate as IsoDateType,
      }));

      for (let i = 0; i < ranges.length; i += 1) {
        for (let j = i + 1; j < ranges.length; j += 1) {
          const a = ranges[i];
          const b = ranges[j];
          if (a === undefined || b === undefined) continue;
          // Half-open: `[1st, 5th)` and `[5th, 9th)` are back-to-back, not overlapping.
          expect(a.start < b.end && b.start < a.end, `${stayId} ${a.start} vs ${b.start}`).toBe(false);
        }
      }
    }
  });

  it('blocks the calendar for every upcoming booking', () => {
    const upcoming = data.bookings.filter((booking) => booking.checkIn >= ANCHOR);

    // Fewer than two would mean `findFreeRange` gave up, and "my bookings" would open
    // with an empty upcoming section.
    expect(upcoming.length).toBeGreaterThanOrEqual(2);

    for (const booking of upcoming) {
      const blocked = data.blockedDates.some(
        (b) =>
          b.stayId === booking.stayId &&
          b.startDate === booking.checkIn &&
          b.endDate === booking.checkOut,
      );
      // A confirmed booking IS the reason a stay is unavailable. If the block is missing,
      // the stay can be double-booked from the UI.
      expect(blocked, booking.id).toBe(true);
    }
  });

  it('leaves each upcoming booking free of every OTHER block on that stay', () => {
    for (const booking of data.bookings.filter((b) => b.checkIn >= ANCHOR)) {
      // Everything blocked on that stay EXCEPT the block this booking itself created.
      const others: DateRangeType[] = data.blockedDates
        .filter((b) => b.stayId === booking.stayId)
        .filter((b) => !(b.startDate === booking.checkIn && b.endDate === booking.checkOut))
        .map((b) => ({ start: b.startDate as IsoDateType, end: b.endDate as IsoDateType }));

      const range: DateRangeType = {
        start: booking.checkIn as IsoDateType,
        end: booking.checkOut as IsoDateType,
      };

      // Asserted through the shared rule rather than a second comparison written here,
      // so the seed and the route handlers cannot disagree about what "available" means.
      expect(isRangeAvailable(range, others), booking.id).toBe(true);
    }
  });
});

describe('buildSeedData — guest reviews', () => {
  it('ensures every guest review rating is an integer 1–5', () => {
    for (const guestReview of data.guestReviews) {
      expect(Number.isInteger(guestReview.rating), guestReview.id).toBe(true);
      expect(guestReview.rating, guestReview.id).toBeGreaterThanOrEqual(1);
      expect(guestReview.rating, guestReview.id).toBeLessThanOrEqual(5);
    }
  });

  it('ensures Maya has at least two past bookings without a review by her', () => {
    const DEMO_USER_ID = 'usr_maya';
    const pastBookings = data.bookings.filter(
      (booking) => booking.userId === DEMO_USER_ID && booking.checkOut < ANCHOR
    );
    const mayaReviewedStays = new Set(
      data.reviews.filter((review) => review.authorId === DEMO_USER_ID).map((review) => review.stayId)
    );
    const eligibleBookings = pastBookings.filter(
      (booking) => !mayaReviewedStays.has(booking.stayId)
    );

    // The "To review" tab must not be empty on first visit.
    expect(eligibleBookings.length).toBeGreaterThanOrEqual(2);
  });
});

describe('buildSeedData — it is worth demoing', () => {
  it('carries enough stays, reviews and cities to exercise the filters', () => {
    expect(data.stays.length).toBeGreaterThanOrEqual(20);
    expect(new Set(data.stays.map((stay) => stay.city)).size).toBeGreaterThanOrEqual(4);
    expect(new Set(data.stays.map((stay) => stay.type)).size).toBe(4);
    expect(data.reviews.length).toBeGreaterThanOrEqual(100);
  });

  it('includes flagged reviews so the moderation queue is not empty', () => {
    const flagged = data.reviews.filter((review) => review.status === 'flagged');
    expect(flagged.length).toBeGreaterThanOrEqual(3);
  });

  /**
   * The other half of "Maya has two past bookings without a review" above. That test
   * keeps the "To review" tab populated; this one keeps "Written" populated, and the two
   * are a pair on purpose — the tabs draw from the same finished trips, so satisfying
   * one by starving the other is the failure mode. Four past trips is what buys both.
   *
   * The flagged row is the load-bearing one. A held review is invisible on the stay's
   * public list, so its author is the only person the app can show it to, which makes
   * "Written" the one screen where the held chip can appear at all. Seeded, it is
   * reachable on first load; unseeded, a reviewer would have to write a review AND trip
   * the spam filter to see a state the app already supports.
   */
  it('gives the demo user a written review of each status so both tabs open full', () => {
    const DEMO_USER_ID = 'usr_maya';
    const byMaya = data.reviews.filter((review) => review.authorId === DEMO_USER_ID);

    expect(byMaya.filter((review) => review.status === 'published')).toHaveLength(1);
    expect(byMaya.filter((review) => review.status === 'flagged')).toHaveLength(1);

    // Written about trips she took, not stays she merely browsed — the endpoint behind
    // this tab joins reviews to bookings, and a review with no trip under it would be
    // seed data the app itself would refuse to create.
    const stayedAt = new Set(
      data.bookings
        .filter((booking) => booking.userId === DEMO_USER_ID && booking.checkOut < ANCHOR)
        .map((booking) => booking.stayId),
    );

    for (const review of byMaya) expect(stayedAt.has(review.stayId), review.id).toBe(true);
  });

  it('spreads ratings across the scale so sorting has something to sort', () => {
    const ratings = new Set(data.reviews.map((review) => review.rating));
    expect(ratings.size).toBeGreaterThanOrEqual(4);
  });

  it('gives the demo user both a past and an upcoming trip', () => {
    const past = data.bookings.filter((booking) => booking.checkOut < ANCHOR);
    const upcoming = data.bookings.filter((booking) => booking.checkIn >= ANCHOR);

    expect(past.length).toBeGreaterThanOrEqual(1);
    expect(upcoming.length).toBeGreaterThanOrEqual(1);
  });

  it('writes a distinct summary for every stay', () => {
    // Twenty-four copies of the same sentence is worse than no summary at all: it makes
    // the feature look broken rather than absent.
    const summaries = data.staySummaries.map((summary) => summary.summary);
    expect(new Set(summaries).size).toBe(summaries.length);

    for (const summary of summaries) {
      // A leftover `{amenity}` renders literally on the page.
      expect(summary).not.toMatch(/\{[a-z]+\}/);
      expect(summary.length).toBeGreaterThan(40);
    }
  });
});
