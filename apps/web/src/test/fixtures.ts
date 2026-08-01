import type { FavoriteWithStayModel } from '@calator/schemas/favorite';
import type { GuestReviewWithStayModel } from '@calator/schemas/guest-review';
import type { ReviewWithAuthorModel, ReviewWithStayModel } from '@calator/schemas/review';
import type { ReviewableStayModel } from '@calator/schemas/reviewable-stay';
import type { StayDetailModel, StayModel, StayRefModel } from '@calator/schemas/stay';
import type { PublicUserModel, UserModel } from '@calator/schemas/user';
import { REVIEW_STATUS } from '@calator/schemas/constants';
import { StayRefSchema } from '@calator/schemas/stay';

/**
 * Domain objects for tests, built from the schemas rather than typed by hand.
 *
 * The point of the `Model` annotations is that these fixtures cannot drift from the
 * contract: add a required field to `StaySchema` and every test that builds a stay stops
 * compiling here, in one file, instead of failing at runtime in thirty.
 *
 * `Partial` overrides because a test should state only the field it is about — a card
 * test that spells out fifteen properties to assert on one has buried its own subject.
 *
 * This lives outside `features/` on purpose: it is not part of any feature, and a
 * fixtures module under `features/common/helpers` would be indistinguishable from app
 * code that ships.
 */

export function makeStay(overrides: Partial<StayModel> = {}): StayModel {
  return {
    id: 'stay_alfama',
    slug: 'alfama-tile-house',
    name: 'Alfama Tile House',
    type: 'apartment',
    city: 'Lisbon',
    country: 'Portugal',
    lat: 38.7139,
    lng: -9.1298,
    description: 'A restored tile-fronted apartment on a quiet Alfama staircase.',
    amenities: ['wifi', 'kitchen'],
    images: ['https://picsum.photos/seed/alfama/800/600'],
    nightlyPriceCents: 12_000,
    currency: 'EUR',
    cleaningFeeCents: 3_500,
    maxGuests: 4,
    avgRating: 4.3,
    reviewCount: 14,
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

export function makeUser(overrides: Partial<UserModel> = {}): UserModel {
  return {
    id: 'usr_maya',
    name: 'Maya Santos',
    email: 'maya@example.com',
    avatarUrl: 'https://example.com/maya.jpg',
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

export function makeFavorite(stay: StayModel = makeStay()): FavoriteWithStayModel {
  return {
    userId: 'usr_maya',
    stayId: stay.id,
    createdAt: '2026-02-01T00:00:00.000Z',
    stay,
  };
}

export function makePublicUser(overrides: Partial<PublicUserModel> = {}): PublicUserModel {
  return {
    id: 'usr_john',
    name: 'John Doe',
    avatarUrl: 'https://example.com/john.jpg',
    ...overrides,
  };
}

export function makeReview(overrides: Partial<ReviewWithAuthorModel> = {}): ReviewWithAuthorModel {
  return {
    id: 'rev_123',
    // Both of these come from the factories rather than being retyped, so a test that
    // overrides the stay id keeps its review attached to it.
    stayId: makeStay().id,
    authorId: makePublicUser().id,
    rating: 5,
    body: 'Amazing stay! The location was perfect and the host was very welcoming.',
    // The value map, not the string: the moderation states are declared once, and a
    // literal here is a second copy of them that no rename would ever reach.
    status: REVIEW_STATUS.published,
    createdAt: '2026-02-15T00:00:00.000Z',
    author: makePublicUser(),
    ...overrides,
  };
}

/**
 * The trimmed stay every `/users/me` feed carries.
 *
 * Built by running the real `pick` over a real stay rather than by hand-listing seven
 * fields: the day `StayRefSchema` gains or loses one, this fixture follows it for free
 * instead of quietly handing tests a shape the endpoint no longer returns.
 */
export function makeStayRef(stay: StayModel = makeStay()): StayRefModel {
  return StayRefSchema.parse(stay);
}

/** A finished trip the "To review" tab would offer. */
export function makeReviewableStay(
  overrides: Partial<ReviewableStayModel> = {},
): ReviewableStayModel {
  return {
    bookingId: 'bkg_alfama',
    checkIn: '2026-03-10',
    checkOut: '2026-03-14',
    stay: makeStayRef(),
    ...overrides,
  };
}

/** A review this user wrote — the "Written" tab's row. */
export function makeReviewWithStay(
  overrides: Partial<ReviewWithStayModel> = {},
): ReviewWithStayModel {
  return {
    id: 'rev_written',
    stayId: makeStay().id,
    authorId: makeUser().id,
    rating: 4,
    body: 'The staircase is steep and the tiles are worth every step of it.',
    status: REVIEW_STATUS.published,
    createdAt: '2026-03-15T09:31:00.000Z',
    stay: makeStayRef(),
    ...overrides,
  };
}

/** A review a host wrote about this user — the "About you" tab's row. */
export function makeGuestReview(
  overrides: Partial<GuestReviewWithStayModel> = {},
): GuestReviewWithStayModel {
  return {
    id: 'grev_alfama',
    stayId: makeStay().id,
    userId: makeUser().id,
    rating: 5,
    body: 'Left the place spotless and watered the plants unasked. Welcome back any time.',
    createdAt: '2026-03-16T09:31:00.000Z',
    stay: makeStayRef(),
    ...overrides,
  };
}

export function makeStayDetail(overrides: Partial<StayDetailModel> = {}): StayDetailModel {
  const stay = makeStay();

  return {
    ...stay,
    summary: {
      stayId: stay.id,
      summary: 'A charming apartment in the heart of Lisbon.',
      highlights: ['Great location', 'Clean and comfortable', 'Friendly host'],
      vibeTags: ['Historic', 'Cozy', 'Central'],
    },
    ...overrides,
  };
}
