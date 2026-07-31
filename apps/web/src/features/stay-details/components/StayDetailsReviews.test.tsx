import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { REVIEW_STATUS } from '@calator/schemas/constants';
import { ApiError } from '@calator/sdk/errors';

import { ASYNC_STATUS } from '~/features/common/types/async-resource.types.ts';
import { makeReview } from '~/test/fixtures.ts';

import { StayDetailsReviews } from './StayDetailsReviews.tsx';

// Mock child components to test Reviews in isolation
vi.mock('./StayDetailsAddReviewForm.tsx', () => ({
  StayDetailsAddReviewForm: () => <div data-testid="add-review-form">Form</div>,
}));

describe('StayDetailsReviews', () => {
  it('displays published reviews only', () => {
    // WHY: Flagged reviews must never be shown publicly (AGENTS.md moderation rule).
    const publishedReview = makeReview({ body: 'Great stay!', status: REVIEW_STATUS.published });
    const flaggedReview = makeReview({ body: 'Spam review', status: REVIEW_STATUS.flagged });

    const reviewsResource = {
      status: ASYNC_STATUS.ready,
      data: {
        items: [publishedReview, flaggedReview],
        total: 2,
        page: 1,
        pageSize: 12,
      },
      error: null,
      isFirstLoad: false,
      isRefreshing: false,
      load: vi.fn(),
    };

    render(
      <StayDetailsReviews
        stayId="stay_test"
        reviewsResource={reviewsResource}
        avgRating={4.5}
        reviewCount={2}
      />,
    );

    expect(screen.getByText('Great stay!')).toBeInTheDocument();
    expect(screen.queryByText('Spam review')).not.toBeInTheDocument();
  });

  it('shows empty state when no reviews exist', () => {
    // WHY: Empty states guide users to the next action (AGENTS.md).
    const reviewsResource = {
      status: ASYNC_STATUS.ready,
      data: { items: [], total: 0, page: 1, pageSize: 12 },
      error: null,
      isFirstLoad: false,
      isRefreshing: false,
      load: vi.fn(),
    };

    render(
      <StayDetailsReviews
        stayId="stay_test"
        reviewsResource={reviewsResource}
        avgRating={0}
        reviewCount={0}
      />,
    );

    expect(screen.getByText('No reviews yet')).toBeInTheDocument();
  });

  it('renders individual ratings as integers with StarRating', () => {
    // WHY: Individual ratings are 1–5 integers, distinct from avgRating (decimal).
    const review = makeReview({ rating: 5 });

    const reviewsResource = {
      status: ASYNC_STATUS.ready,
      data: { items: [review], total: 1, page: 1, pageSize: 12 },
      error: null,
      isFirstLoad: false,
      isRefreshing: false,
      load: vi.fn(),
    };

    render(
      <StayDetailsReviews
        stayId="stay_test"
        reviewsResource={reviewsResource}
        avgRating={5.0}
        reviewCount={1}
      />,
    );

    // StarRating component renders with role="img" and aria-label
    expect(screen.getByRole('img', { name: /5\.0 out of 5/ })).toBeInTheDocument();
  });

  it('displays author name and formatted date', () => {
    // WHY: Attribution and recency are essential review metadata.
    const review = makeReview({
      author: { id: 'usr_test', name: 'Jane Doe', avatarUrl: 'https://example.com/avatar.jpg' },
      createdAt: '2026-02-15T00:00:00.000Z',
    });

    const reviewsResource = {
      status: ASYNC_STATUS.ready,
      data: { items: [review], total: 1, page: 1, pageSize: 12 },
      error: null,
      isFirstLoad: false,
      isRefreshing: false,
      load: vi.fn(),
    };

    render(
      <StayDetailsReviews
        stayId="stay_test"
        reviewsResource={reviewsResource}
        avgRating={5.0}
        reviewCount={1}
      />,
    );

    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
    // Date format may vary by locale, so just check that a date-like string is present
    expect(screen.getByText(/2026/)).toBeInTheDocument();
  });

  it('shows error state with retry button on fetch failure', () => {
    // WHY: Error states with recovery options are mandatory (AGENTS.md).
    const mockLoad = vi.fn();
    const reviewsResource = {
      status: ASYNC_STATUS.error,
      data: null,
      error: new ApiError(500, 'internal', 'Network error'),
      isFirstLoad: false,
      isRefreshing: false,
      load: mockLoad,
    };

    render(
      <StayDetailsReviews
        stayId="stay_test"
        reviewsResource={reviewsResource}
        avgRating={0}
        reviewCount={0}
      />,
    );

    expect(screen.getByText('Reviews did not load')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });

  it('always renders the add review form', () => {
    // WHY: Users should always be able to add a review, regardless of list state.
    const reviewsResource = {
      status: ASYNC_STATUS.ready,
      data: { items: [], total: 0, page: 1, pageSize: 12 },
      error: null,
      isFirstLoad: false,
      isRefreshing: false,
      load: vi.fn(),
    };

    render(
      <StayDetailsReviews
        stayId="stay_test"
        reviewsResource={reviewsResource}
        avgRating={0}
        reviewCount={0}
      />,
    );

    expect(screen.getByTestId('add-review-form')).toBeInTheDocument();
  });
});
