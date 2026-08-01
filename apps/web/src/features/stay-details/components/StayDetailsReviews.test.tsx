import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { ReviewsResponseType } from '@calator/schemas/api';
import { REVIEW_STATUS } from '@calator/schemas/constants';
import { ApiError } from '@calator/sdk/errors';

import type { AsyncResourceType } from '~/features/common/types/async-resource.types.ts';
import { ASYNC_STATUS } from '~/features/common/types/async-resource.types.ts';
import { makeReview } from '~/test/fixtures.ts';

import { StayDetailsReviews } from './StayDetailsReviews.tsx';

/** A ready resource holding exactly these reviews. Five properties nobody wants to retype. */
function readyWith(items: ReviewsResponseType['items']): AsyncResourceType<ReviewsResponseType> {
  return {
    status: ASYNC_STATUS.ready,
    data: { items, total: items.length, page: 1, pageSize: 12 },
    error: null,
    isFirstLoad: false,
    isRefreshing: false,
    load: vi.fn(),
  };
}

describe('StayDetailsReviews', () => {
  it('displays published reviews only', () => {
    // WHY: Flagged reviews must never be shown publicly (AGENTS.md moderation rule).
    const publishedReview = makeReview({ body: 'Great stay!', status: REVIEW_STATUS.published });
    const flaggedReview = makeReview({ body: 'Spam review', status: REVIEW_STATUS.flagged });

    render(
      <StayDetailsReviews
        reviewsResource={readyWith([publishedReview, flaggedReview])}
        avgRating={4.5}
        reviewCount={2}
        canReview={false}
      />,
    );

    expect(screen.getByText('Great stay!')).toBeInTheDocument();
    expect(screen.queryByText('Spam review')).not.toBeInTheDocument();
  });

  it('shows empty state when no reviews exist', () => {
    // WHY: Empty states are part of every screen's definition of done (AGENTS.md).
    render(
      <StayDetailsReviews
        reviewsResource={readyWith([])}
        avgRating={0}
        reviewCount={0}
        canReview={false}
      />,
    );

    expect(screen.getByText('No reviews yet')).toBeInTheDocument();
  });

  it('renders individual ratings as integers with StarRating', () => {
    // WHY: Individual ratings are 1–5 integers, distinct from avgRating (decimal).
    render(
      <StayDetailsReviews
        reviewsResource={readyWith([makeReview({ rating: 5 })])}
        avgRating={5.0}
        reviewCount={1}
        canReview={false}
      />,
    );

    // StarRating component renders with role="img" and aria-label
    expect(screen.getByRole('img', { name: /5\.0 out of 5/ })).toBeInTheDocument();
  });

  it('displays author name and the calendar day the review was written', () => {
    // WHY: Attribution and recency are essential review metadata. The date goes through
    // `formatTimestamp` — the one narrowing that keeps a UTC timestamp from rendering as
    // the day before west of Greenwich, which is where this suite's pinned TZ stands.
    const review = makeReview({
      author: { id: 'usr_test', name: 'Jane Doe', avatarUrl: 'https://example.com/avatar.jpg' },
      createdAt: '2026-02-15T00:00:00.000Z',
    });

    render(
      <StayDetailsReviews
        reviewsResource={readyWith([review])}
        avgRating={5.0}
        reviewCount={1}
        canReview={false}
      />,
    );

    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
    expect(screen.getByText('15 Feb 2026')).toBeInTheDocument();
  });

  it('shows error state with retry button on fetch failure', () => {
    // WHY: Error states with recovery options are mandatory (AGENTS.md).
    const mockLoad = vi.fn();

    render(
      <StayDetailsReviews
        reviewsResource={{
          status: ASYNC_STATUS.error,
          data: null,
          error: new ApiError(500, 'internal', 'Network error'),
          isFirstLoad: false,
          isRefreshing: false,
          load: mockLoad,
        }}
        avgRating={0}
        reviewCount={0}
        canReview={false}
      />,
    );

    expect(screen.getByText('Reviews did not load')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });

  it('renders NO write form, not even for a traveller who has earned the review', () => {
    // WHY: F1, and the point of the whole change. Details is read-only: eligibility buys
    // a POINTER to /reviews and nothing else. A form that reappeared here would put the
    // write flow back on the screen that is trying to sell the stay, and would put a
    // second, drifting copy of the review form back in the codebase.
    render(
      <StayDetailsReviews
        reviewsResource={readyWith([])}
        avgRating={0}
        reviewCount={0}
        canReview
      />,
    );

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /submit|post|write/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
  });

  it('points an eligible traveller at My Reviews, and stays silent for everyone else', () => {
    // WHY: the invitation has to be reachable — a sentence with no link is a dead end —
    // and it must not appear for someone who has never stayed, for whom it would be an
    // offer the write endpoint would refuse with a 403.
    const { rerender } = render(
      <StayDetailsReviews
        reviewsResource={readyWith([makeReview()])}
        avgRating={5}
        reviewCount={1}
        canReview
      />,
    );

    expect(screen.getByRole('link', { name: 'My Reviews' })).toHaveAttribute('href', '/reviews');

    rerender(
      <StayDetailsReviews
        reviewsResource={readyWith([makeReview()])}
        avgRating={5}
        reviewCount={1}
        canReview={false}
      />,
    );

    expect(screen.queryByRole('link', { name: 'My Reviews' })).not.toBeInTheDocument();
  });
});
