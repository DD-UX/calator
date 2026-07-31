import { REVIEW_STATUS } from '@calator/schemas/constants';

/**
 * `stays.avg_rating` and `stays.review_count` are denormalized — they summarize the
 * `reviews` rows. This is the ONE function that computes them.
 *
 * Computing them inline at each write site is precisely how a denormalized column
 * drifts from the rows it claims to summarize: the seed rounds one way, the review
 * endpoint another, and six months later a stay shows 4.2 stars over 8 reviews that
 * average 4.4. One function, called from every site, plus a unit test pinning the
 * invariant over the whole seeded set.
 *
 * **Only published reviews count.** A flagged review never renders, so letting it
 * move the public average would leak moderated content through the back door.
 */

export interface ReviewLike {
  rating: number;
  status: string;
}

export interface ReviewSummaryType {
  avgRating: number;
  reviewCount: number;
}

export function summarizeReviews(reviews: readonly ReviewLike[]): ReviewSummaryType {
  const published = reviews.filter((review) => review.status === REVIEW_STATUS.published);

  if (published.length === 0) {
    return { avgRating: 0, reviewCount: 0 };
  }

  const total = published.reduce((sum, review) => sum + review.rating, 0);

  // One decimal, because that is what the UI shows. Storing more precision than is
  // ever displayed just creates a value that disagrees with the screen.
  const avgRating = Math.round((total / published.length) * 10) / 10;

  return { avgRating, reviewCount: published.length };
}
