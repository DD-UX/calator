import type {
  MeResponseType,
  MyGuestReviewsResponseType,
  MyReviewsResponseType,
  ReviewableStaysResponseType,
} from '@calator/schemas/api';
import {
  MeResponseSchema,
  MyGuestReviewsResponseSchema,
  MyReviewsResponseSchema,
  ReviewableStaysResponseSchema,
} from '@calator/schemas/api';

import { request } from './request.ts';

/**
 * `GET /api/me` — fetch the current user's profile.
 *
 * The userId is resolved server-side from the cookie (falling back to DEMO_USER_ID when
 * no cookie is set). This endpoint never fails with 401 — it always returns a user.
 */
export async function getMe(signal?: AbortSignal): Promise<MeResponseType> {
  return request('/me', MeResponseSchema, signal !== undefined ? { signal } : {});
}

/**
 * `GET /api/users/me/reviews` — the reviews this user has written, newest first.
 *
 * Includes flagged ones. The author is the single person entitled to know their review
 * exists and is waiting on a moderator, so the caller must render `status` rather than
 * assume every row here is live — the public list on a stay shows only published.
 */
export async function getMyReviews(signal?: AbortSignal): Promise<MyReviewsResponseType> {
  return request(
    '/users/me/reviews',
    MyReviewsResponseSchema,
    signal !== undefined ? { signal } : {},
  );
}

/**
 * `GET /api/users/me/guest-reviews` — what hosts wrote about this user, newest first.
 *
 * Read-only in this product: there is no host-facing surface to write them from. The
 * subject of these reviews is the user, and the author is the stay, which is why each
 * item carries a stay and no author.
 */
export async function getMyGuestReviews(signal?: AbortSignal): Promise<MyGuestReviewsResponseType> {
  return request(
    '/users/me/guest-reviews',
    MyGuestReviewsResponseSchema,
    signal !== undefined ? { signal } : {},
  );
}

/**
 * `GET /api/users/me/reviewable-stays` — the stays this user has earned a review of.
 *
 * The feed behind the "To review" tab. The server applies the same eligibility rule that
 * `createReview` is judged by, so anything returned here is guaranteed acceptable to the
 * write endpoint — a card the POST would refuse is the bug this endpoint exists to make
 * impossible. Repeat visits collapse to one entry carrying the most recent finished trip.
 */
export async function getReviewableStays(
  signal?: AbortSignal,
): Promise<ReviewableStaysResponseType> {
  return request(
    '/users/me/reviewable-stays',
    ReviewableStaysResponseSchema,
    signal !== undefined ? { signal } : {},
  );
}
