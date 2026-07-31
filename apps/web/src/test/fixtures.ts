import type { FavoriteWithStayModel } from '@calator/schemas/favorite';
import type { ReviewWithAuthorModel } from '@calator/schemas/review';
import type { StayDetailModel, StayModel } from '@calator/schemas/stay';
import type { PublicUserModel, UserModel } from '@calator/schemas/user';
import { REVIEW_STATUS } from '@calator/schemas/constants';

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
