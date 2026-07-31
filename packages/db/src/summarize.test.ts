import { describe, expect, it } from 'vitest';

import { summarizeReviews, type ReviewLike } from './summarize.ts';

/**
 * These columns are denormalized, so the only thing standing between them and quiet
 * drift is this function and this file.
 */

function published(...ratings: number[]): ReviewLike[] {
  return ratings.map((rating) => ({ rating, status: 'published' }));
}

describe('summarizeReviews', () => {
  it('reports zero for a stay with no reviews', () => {
    // Not `null`, and not "no rating yet" — the column is NOT NULL and the UI needs a
    // number it can compare against a filter.
    expect(summarizeReviews([])).toEqual({ avgRating: 0, reviewCount: 0 });
  });

  it('averages the ratings and counts them', () => {
    expect(summarizeReviews(published(5, 4, 3))).toEqual({ avgRating: 4, reviewCount: 3 });
  });

  it('rounds to the one decimal the UI actually shows', () => {
    // 4 + 4 + 5 = 13 / 3 = 4.333…
    expect(summarizeReviews(published(4, 4, 5)).avgRating).toBe(4.3);
    // 4 + 5 + 5 = 14 / 3 = 4.666…
    expect(summarizeReviews(published(4, 5, 5)).avgRating).toBe(4.7);
  });

  it('excludes flagged reviews from both the average and the count', () => {
    const reviews: ReviewLike[] = [...published(5, 5), { rating: 1, status: 'flagged' }];

    // If the 1 leaked in the average would be 3.7. A moderated review that still drags
    // the public rating down is moderation that did not happen.
    expect(summarizeReviews(reviews)).toEqual({ avgRating: 5, reviewCount: 2 });
  });

  it('treats a stay whose every review is flagged as unrated', () => {
    const reviews: ReviewLike[] = [
      { rating: 1, status: 'flagged' },
      { rating: 2, status: 'flagged' },
    ];

    expect(summarizeReviews(reviews)).toEqual({ avgRating: 0, reviewCount: 0 });
  });

  it('ignores statuses it does not know about', () => {
    // The filter is an allow-list on `published`, not a deny-list on `flagged`. A status
    // added later must not silently start counting towards the public average.
    const reviews: ReviewLike[] = [...published(5), { rating: 1, status: 'pending' }];

    expect(summarizeReviews(reviews)).toEqual({ avgRating: 5, reviewCount: 1 });
  });
});
