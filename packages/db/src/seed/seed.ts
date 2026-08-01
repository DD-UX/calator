import { BOOKING_STATUS, CURRENCY, REVIEW_STATUS } from '@calator/schemas/constants';
import {
  addDays,
  IsoDateSchema,
  isRangeAvailable,
  todayIso,
  type DateRangeType,
  type IsoDateType,
} from '@calator/schemas/date-range';
import { computeBookingPrice } from '@calator/schemas/money';

// Type-only: this module never writes. The tables appear solely as `$inferInsert`
// sources, which is what keeps the row shapes tied to the schema without giving the
// pure half of the seed any way to reach a database.
import type {
  blockedDates,
  bookings,
  favorites,
  guestReviews,
  reviews,
  stays,
  staySummaries,
  users,
} from '../schema.ts';
import { summarizeReviews } from '../summarize.ts';
import {
  avatarForUser,
  CITIES,
  DEMO_USER,
  FLAGGED_REVIEW_BODIES,
  GUEST_REVIEW_BODIES,
  HIGHLIGHT_POOL,
  imagesForStay,
  REVIEW_AUTHORS,
  REVIEW_CLOSERS,
  REVIEW_OBSERVATIONS,
  REVIEW_OPENERS,
  STAYS,
  SUMMARY_FRAMES,
  TYPE_NOUN,
  type StayFixture,
} from './content.ts';
import { createRng, type RngType } from './rng.ts';

/**
 * The seed, in two halves.
 *
 * `buildSeedData()` is **pure**: same seed and same anchor date in, byte-identical rows
 * out, with no database anywhere near it. `applySeed()` is the half that touches
 * SQLite. Splitting them is what lets the determinism test assert the interesting
 * property — that two runs agree — by calling one function twice, instead of seeding
 * twice and diffing two binary files it would then have to interpret.
 *
 * See `docs/decisions.md`, "Phase 1 — schemas + db + seed".
 */

/** Fixed, so the composition of the curated pools is stable across machines. */
const RNG_SEED = 0x63616c61; // 'cala'

/* -------------------------------------------------------------------------- */
/* Anchoring                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Every relative date in the seed hangs off this one value.
 *
 * `CALATOR_SEED_TODAY` exists because "two runs produce the same rows" is otherwise
 * false across UTC midnight, which would make the determinism test fail at 01:00 and
 * pass at 01:00:01 — the worst kind of red.
 */
export function seedToday(): IsoDateType {
  const override = process.env['CALATOR_SEED_TODAY'];
  if (override === undefined) return todayIso();

  const parsed = IsoDateSchema.safeParse(override);
  if (!parsed.success) {
    throw new Error(`CALATOR_SEED_TODAY must be an ISO date (YYYY-MM-DD), got: ${override}`);
  }

  return parsed.data;
}

/** `createdAt` columns are timestamps; the seed only ever reasons in whole days. */
function atMidnight(date: IsoDateType): string {
  return `${date}T00:00:00.000Z`;
}

/* -------------------------------------------------------------------------- */
/* Row types, taken from the tables themselves                                 */
/* -------------------------------------------------------------------------- */

export interface SeedDataType {
  users: (typeof users.$inferInsert)[];
  stays: (typeof stays.$inferInsert)[];
  blockedDates: (typeof blockedDates.$inferInsert)[];
  reviews: (typeof reviews.$inferInsert)[];
  guestReviews: (typeof guestReviews.$inferInsert)[];
  favorites: (typeof favorites.$inferInsert)[];
  bookings: (typeof bookings.$inferInsert)[];
  staySummaries: (typeof staySummaries.$inferInsert)[];
}

/* -------------------------------------------------------------------------- */
/* Reviews                                                                     */
/* -------------------------------------------------------------------------- */

type BandType = 'high' | 'mid' | 'low';

/**
 * Weighted towards the top, because a marketplace whose ratings are uniform over 1–5
 * looks like test data. The tail matters too: without any 2s the "sort by rating"
 * control has nothing to prove.
 */
function pickRating(rng: RngType): number {
  const roll = rng.next();
  if (roll < 0.52) return 5;
  if (roll < 0.82) return 4;
  if (roll < 0.93) return 3;
  if (roll < 0.98) return 2;
  return 1;
}

function bandFor(rating: number): BandType {
  if (rating >= 4) return 'high';
  if (rating === 3) return 'mid';
  return 'low';
}

function composeBody(rng: RngType, band: BandType): string {
  const openers: readonly [string, ...string[]] = REVIEW_OPENERS[band];
  const closers: readonly [string, ...string[]] = REVIEW_CLOSERS[band];

  return [rng.pick(openers), rng.pick(REVIEW_OBSERVATIONS), rng.pick(closers)].join(' ');
}

function buildReviewsForStay(
  rng: RngType,
  stayId: string,
  slug: string,
  today: IsoDateType,
  withFlagged: boolean,
): (typeof reviews.$inferInsert)[] {
  // Capped at the author count so nobody reviews the same stay twice — which the
  // schema permits but a marketplace would not.
  const count = rng.int(6, Math.min(12, REVIEW_AUTHORS.length));
  const authors = rng.sample(REVIEW_AUTHORS, count);

  // Annotated, not inferred: from the literal `REVIEW_STATUS.published` below, TypeScript
  // would narrow `status` to `"published"` and then reject the flagged row appended after.
  const rows: (typeof reviews.$inferInsert)[] = authors.map((author, index) => {
    const rating = pickRating(rng);

    return {
      id: `rev_${slug}_${index + 1}`,
      stayId,
      authorId: author.id,
      rating,
      body: composeBody(rng, bandFor(rating)),
      status: REVIEW_STATUS.published,
      // Spread backwards over roughly a year, newest first.
      createdAt: atMidnight(addDays(today, -rng.int(3, 400))),
    };
  });

  if (withFlagged) {
    const author = rng.pick(REVIEW_AUTHORS);
    rows.push({
      id: `rev_${slug}_flagged`,
      stayId,
      authorId: author.id,
      rating: 1,
      body: rng.pick(FLAGGED_REVIEW_BODIES),
      status: REVIEW_STATUS.flagged,
      createdAt: atMidnight(addDays(today, -rng.int(1, 60))),
    });
  }

  return rows;
}

/* -------------------------------------------------------------------------- */
/* Availability                                                                */
/* -------------------------------------------------------------------------- */

/**
 * Blocked ranges are laid down by walking a cursor forward, so they cannot overlap by
 * construction. Generating them independently and rejecting collisions would be the
 * same result reached less reliably.
 */
function buildBlockedRanges(rng: RngType, today: IsoDateType): DateRangeType[] {
  const ranges: DateRangeType[] = [];
  const wanted = rng.int(2, 4);
  let offset = rng.int(2, 12);

  for (let i = 0; i < wanted; i += 1) {
    const nights = rng.int(2, 7);
    if (offset + nights > 90) break;

    ranges.push({ start: addDays(today, offset), end: addDays(today, offset + nights) });
    offset += nights + rng.int(4, 18);
  }

  return ranges;
}

/**
 * Finds a range the stay is actually free for, using the same `isRangeAvailable` the
 * route handlers will use. The seed asserting its own consistency through the shared
 * rule — rather than a second, subtly different one written here — is the point.
 */
function findFreeRange(
  rng: RngType,
  today: IsoDateType,
  blocked: readonly DateRangeType[],
  nights: number,
  minOffset: number,
  maxOffset: number,
): DateRangeType | null {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const start = addDays(today, rng.int(minOffset, maxOffset));
    const candidate: DateRangeType = { start, end: addDays(start, nights) };
    if (isRangeAvailable(candidate, blocked)) return candidate;
  }

  return null;
}

/* -------------------------------------------------------------------------- */
/* Summaries                                                                   */
/* -------------------------------------------------------------------------- */

function buildSummary(
  rng: RngType,
  fixture: StayFixture,
  avgRating: number,
  reviewCount: number,
): typeof staySummaries.$inferInsert {
  const city = CITIES[fixture.cityKey];

  const summary = rng
    .pick(SUMMARY_FRAMES)
    .replaceAll('{name}', fixture.name)
    .replaceAll('{type}', TYPE_NOUN[fixture.type])
    .replaceAll('{city}', city.city)
    .replaceAll('{vibe}', rng.pick(fixture.vibeTags))
    .replaceAll('{amenity}', rng.pick(fixture.amenities))
    .replaceAll('{rating}', avgRating.toFixed(1))
    .replaceAll('{count}', String(reviewCount));

  return {
    stayId: `stay_${fixture.slug}`,
    summary,
    highlights: rng.sample(HIGHLIGHT_POOL, 3),
    vibeTags: [...fixture.vibeTags],
  };
}

/* -------------------------------------------------------------------------- */
/* Bookings                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * The shape of the demo user's travel history.
 *
 * Named rather than inlined because two separate passes used to test `index >= 2` — the
 * booking pass and the guest-review pass — and nothing said they were the same 2. Moving
 * the boundary meant finding both, and missing one would have handed a host's verdict to
 * a trip that has not happened yet.
 *
 * The past count is driven by what the reviews screen has to show, not by realism:
 * `REVIEWS_ALREADY_WRITTEN` of these trips are spoken for, and the remainder are what
 * "To review" offers. Two left over is enough to prove the list is a list.
 */
const PAST_TRIPS = 4;
const UPCOMING_TRIPS = 2;
const REVIEWS_ALREADY_WRITTEN = 2;

const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/**
 * Matches `ConfirmationCodeSchema`. The alphabet omits `0`, `1`, `I` and `O` because
 * these codes get read aloud and typed from a screenshot.
 */
function confirmationCode(rng: RngType, taken: Set<string>): string {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    let code = 'CAL-';
    for (let i = 0; i < 6; i += 1) code += CODE_ALPHABET[rng.int(0, CODE_ALPHABET.length - 1)];
    if (!taken.has(code)) {
      taken.add(code);
      return code;
    }
  }

  throw new Error('Could not generate a unique confirmation code');
}

/* -------------------------------------------------------------------------- */
/* The seed                                                                    */
/* -------------------------------------------------------------------------- */

export function buildSeedData(today: IsoDateType = seedToday()): SeedDataType {
  const rng = createRng(RNG_SEED);

  const data: SeedDataType = {
    users: [],
    stays: [],
    blockedDates: [],
    reviews: [],
    guestReviews: [],
    favorites: [],
    bookings: [],
    staySummaries: [],
  };

  /* --- people ----------------------------------------------------------- */

  for (const person of [DEMO_USER, ...REVIEW_AUTHORS]) {
    data.users.push({
      id: person.id,
      name: person.name,
      email: person.email,
      avatarUrl: avatarForUser(person.id),
      createdAt: atMidnight(addDays(today, -420)),
    });
  }

  /* --- stays, their reviews, availability and summaries ------------------ */

  // Blocked ranges are kept per stay so the booking pass below can ask what is free
  // without reading back from the row list it is still building.
  const blockedByStay = new Map<string, DateRangeType[]>();

  STAYS.forEach((fixture, index) => {
    const stayId = `stay_${fixture.slug}`;
    const city = CITIES[fixture.cityKey];

    // Every fifth stay carries a flagged review. Left to `chance()` the count would
    // still be deterministic, but it could deterministically be zero — and the
    // moderation screen needs rows to show.
    const stayReviews = buildReviewsForStay(rng, stayId, fixture.slug, today, index % 5 === 2);
    const { avgRating, reviewCount } = summarizeReviews(stayReviews);

    data.reviews.push(...stayReviews);

    data.stays.push({
      id: stayId,
      slug: fixture.slug,
      name: fixture.name,
      type: fixture.type,
      city: city.city,
      country: city.country,
      lat: city.lat,
      lng: city.lng,
      description: fixture.description,
      amenities: [...fixture.amenities],
      images: imagesForStay(fixture.slug),
      nightlyPriceCents: fixture.nightlyPriceCents,
      currency: CURRENCY,
      cleaningFeeCents: fixture.cleaningFeeCents,
      maxGuests: fixture.maxGuests,
      avgRating,
      reviewCount,
      createdAt: atMidnight(addDays(today, -(300 - index * 7))),
    });

    const ranges = buildBlockedRanges(rng, today);
    blockedByStay.set(stayId, ranges);

    ranges.forEach((range, rangeIndex) => {
      data.blockedDates.push({
        id: `blk_${fixture.slug}_${rangeIndex + 1}`,
        stayId,
        startDate: range.start,
        endDate: range.end,
      });
    });

    data.staySummaries.push(buildSummary(rng, fixture, avgRating, reviewCount));
  });

  /* --- what the demo user has done -------------------------------------- */

  const favouriteStays = rng.sample(data.stays, 6);

  for (const stay of favouriteStays) {
    data.favorites.push({
      userId: DEMO_USER.id,
      stayId: stay.id,
      createdAt: atMidnight(addDays(today, -rng.int(5, 90))),
    });
  }

  const codes = new Set<string>();

  // Trips already taken and trips still to come, so "my bookings" has both a past and a
  // future section on first load rather than one empty one.
  //
  // FOUR PAST TRIPS, NOT TWO, because the past ones now have two jobs. Two of them are
  // already reviewed and two are still owed one, which is what lets "My reviews" open
  // with every tab holding something. At two, giving Maya anything to show under
  // "Written" necessarily emptied "To review" — the tabs were competing for the same
  // trips.
  const bookedStays = rng.sample(data.stays, PAST_TRIPS + UPCOMING_TRIPS);

  bookedStays.forEach((stay, index) => {
    const upcoming = index >= PAST_TRIPS;
    const nights = rng.int(2, 6);
    const blocked = blockedByStay.get(stay.id) ?? [];

    // Past trips are placed in the past, where no blocked range lives, so they need no
    // availability check. Future ones must not sit on top of a blocked range, and once
    // chosen they become one — a confirmed booking IS why a stay is unavailable.
    let checkIn: IsoDateType;
    let checkOut: IsoDateType;

    if (upcoming) {
      const free = findFreeRange(rng, today, blocked, nights, 95, 170);
      if (free === null) return;
      checkIn = free.start;
      checkOut = free.end;
    } else {
      checkIn = addDays(today, -rng.int(40, 300));
      checkOut = addDays(checkIn, nights);
    }

    const price = computeBookingPrice({
      nightlyPriceCents: stay.nightlyPriceCents,
      cleaningFeeCents: stay.cleaningFeeCents,
      checkIn,
      checkOut,
    });

    data.bookings.push({
      id: `bkg_${index + 1}`,
      confirmationCode: confirmationCode(rng, codes),
      userId: DEMO_USER.id,
      stayId: stay.id,
      checkIn,
      checkOut,
      guests: rng.int(1, Math.min(stay.maxGuests, 4)),
      guestName: DEMO_USER.name,
      guestEmail: DEMO_USER.email,
      subtotalCents: price.subtotalCents,
      cleaningFeeCents: price.cleaningFeeCents,
      taxesCents: price.taxesCents,
      totalCents: price.totalCents,
      status: BOOKING_STATUS.confirmed,
      createdAt: atMidnight(addDays(checkIn, -rng.int(7, 45))),
    });

    if (upcoming) {
      data.blockedDates.push({
        id: `blk_booking_${index + 1}`,
        stayId: stay.id,
        startDate: checkIn,
        endDate: checkOut,
      });
    }
  });

  /* --- what the demo user has already said ------------------------------- */

  // Maya has written about her two oldest finished trips; the rest are still owed one.
  // Without this the "Written" tab opened empty on a fresh seed, which made a whole tab
  // and its held chip unreachable in a demo — the reviewer would have had to write a
  // review AND trip the spam filter to see a state the app already supports.
  //
  // One of the two is flagged on purpose. A flagged review is hidden from the stay's
  // public list, so its author is the only person who can be shown it exists — that is
  // the entire reason the tab has a chip, and an unreachable state is an unproven one.
  const reviewedByMaya = data.bookings.slice(0, REVIEWS_ALREADY_WRITTEN);

  reviewedByMaya.forEach((booking, index) => {
    // The last one is the held one, so the tab shows a published row above a held row
    // rather than opening on the exception.
    const held = index === REVIEWS_ALREADY_WRITTEN - 1;
    // `1` literal to match `buildReviewsForStay`'s flagged row rather than importing a
    // constant this module otherwise never needs: every flagged review in the seed is a
    // one-star rant, and the two should stay recognisably the same kind of row.
    const rating = held ? 1 : pickRating(rng);

    data.reviews.push({
      id: `rev_maya_${index + 1}`,
      stayId: booking.stayId,
      authorId: DEMO_USER.id,
      rating,
      // The held one reads as spam because that is what the demo moderator catches, and
      // the dialog promises exactly that: "reviews that read as spam are held".
      body: held ? rng.pick(FLAGGED_REVIEW_BODIES) : composeBody(rng, bandFor(rating)),
      status: held ? REVIEW_STATUS.flagged : REVIEW_STATUS.published,
      // Days after coming home, not months. The trip is what prompted the writing.
      createdAt: atMidnight(addDays(booking.checkOut, rng.int(2, 12))),
    });
  });

  // Maya's reviews arrive AFTER the stay loop computed each stay's rating from the
  // reviews it knew about, so the stays she just reviewed now carry a count that
  // disagrees with the rows counting toward it — "4.6 · 9 reviews" printed over a list
  // of ten. Recompute those stays, and their summary prose with them: the frames quote
  // `{rating}` and `{count}`, so a stale summary is a second place the number is wrong.
  for (const stayId of new Set(reviewedByMaya.map((booking) => booking.stayId))) {
    const stay = data.stays.find((row) => row.id === stayId);
    const fixture = STAYS.find((row) => `stay_${row.slug}` === stayId);
    if (stay === undefined || fixture === undefined) continue;

    const { avgRating, reviewCount } = summarizeReviews(
      data.reviews.filter((review) => review.stayId === stayId),
    );

    // A flagged review counts toward nothing, so the stay it landed on needs no repair.
    // Skipping it also keeps the RNG untouched, which keeps its summary prose stable.
    if (stay.avgRating === avgRating && stay.reviewCount === reviewCount) continue;

    stay.avgRating = avgRating;
    stay.reviewCount = reviewCount;

    const summaryIndex = data.staySummaries.findIndex((row) => row.stayId === stayId);
    if (summaryIndex >= 0) {
      data.staySummaries[summaryIndex] = buildSummary(rng, fixture, avgRating, reviewCount);
    }
  }

  /* --- guest reviews ----------------------------------------------------- */

  // One guest review per Maya's past booking (authored "by" that stay), plus a few for
  // other users so the table isn't single-purpose. Ratings weighted high (hosts are polite),
  // integers only.
  data.bookings.forEach((booking, index) => {
    const upcoming = index >= PAST_TRIPS;
    if (upcoming) return; // Only review completed stays

    const rating = pickRating(rng); // Reuse the weighted rating picker

    data.guestReviews.push({
      id: `grev_${booking.id}`,
      stayId: booking.stayId,
      userId: booking.userId,
      rating,
      body: rng.pick(GUEST_REVIEW_BODIES),
      createdAt: atMidnight(addDays(booking.checkOut, rng.int(1, 7))),
    });
  });

  // A handful for other users so the data looks real
  const otherGuests = rng.sample(REVIEW_AUTHORS, 3);
  const otherStays = rng.sample(data.stays, 3);
  otherGuests.forEach((guest, index) => {
    const stay = otherStays[index];
    if (!stay) return;

    const rating = pickRating(rng);

    data.guestReviews.push({
      id: `grev_other_${index + 1}`,
      stayId: stay.id,
      userId: guest.id,
      rating,
      body: rng.pick(GUEST_REVIEW_BODIES),
      createdAt: atMidnight(addDays(today, -rng.int(30, 365))),
    });
  });

  return data;
}
