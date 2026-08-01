import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@calator/sdk/errors';

import { makeReviewableStay, makeStay, makeStayDetail, makeStayRef } from '~/test/fixtures.ts';

import { StayDetailsContent } from './StayDetailsContent.tsx';

// Mock Next.js navigation
vi.mock('next/navigation', () => ({
  notFound: vi.fn(),
}));

// Mock SDK functions
vi.mock('@calator/sdk/stays', () => ({
  getStayDetail: vi.fn(),
  getAvailability: vi.fn(),
}));

vi.mock('@calator/sdk/reviews', () => ({
  getReviews: vi.fn(),
}));

vi.mock('@calator/sdk/me', () => ({
  getReviewableStays: vi.fn(),
}));

const mockStays = vi.mocked(await import('@calator/sdk/stays'));
const mockReviews = vi.mocked(await import('@calator/sdk/reviews'));
const mockMe = vi.mocked(await import('@calator/sdk/me'));

// Mock child components to test orchestration in isolation. Reviews reports the one prop
// this orchestrator actually decides — whether the traveller may write about this stay.
vi.mock('./StayDetailsGallery.tsx', () => ({
  StayDetailsGallery: () => <div data-testid="gallery">Gallery</div>,
}));
vi.mock('./StayDetailsMain.tsx', () => ({
  StayDetailsMain: () => <div data-testid="main">Main</div>,
}));
vi.mock('./StayDetailsReviews.tsx', () => ({
  StayDetailsReviews: ({ canReview }: { canReview: boolean }) => (
    <div data-testid="reviews">{canReview ? 'can-review' : 'read-only'}</div>
  ),
}));
vi.mock('./StayDetailsBookingPanel.tsx', () => ({
  StayDetailsBookingPanel: () => <div data-testid="booking">Booking</div>,
}));
vi.mock('./StayDetailsSkeleton.tsx', () => ({
  StayDetailsSkeleton: () => <div data-testid="skeleton">Loading...</div>,
}));

describe('StayDetailsContent', () => {
  beforeEach(() => {
    // The default for every test that is not about eligibility: a traveller with no
    // finished trips. Set here rather than left undefined so a forgotten mock fails as a
    // type error at the call site instead of silently resolving to `undefined`.
    mockMe.getReviewableStays.mockResolvedValue({ items: [] });
  });

  it('shows skeleton on first load', () => {
    // WHY: First-load skeletons are mandatory loading states (AGENTS.md).
    // The component should show a structural twin while data is being fetched.
    mockStays.getStayDetail.mockReturnValue(new Promise(() => {})); // Never resolves

    render(<StayDetailsContent slug="test-stay" searchParams={{}} />);

    expect(screen.getByTestId('skeleton')).toBeInTheDocument();
  });

  // Note: 404 -> notFound() is tested in e2e rather than unit tests,
  // as it involves Next.js navigation integration.

  it('shows error state for non-404 failures', async () => {
    // WHY: Network errors and 500s should show a retry-able error state.
    mockStays.getStayDetail.mockRejectedValue(new ApiError(500, 'internal', 'Server error'));

    render(<StayDetailsContent slug="test-stay" searchParams={{}} />);

    expect(await screen.findByText(/stay details did not load/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });

  it('renders all sections when data loads successfully', async () => {
    // WHY: Verify the orchestrator composes all child components correctly.
    mockStays.getStayDetail.mockResolvedValue(makeStayDetail());
    mockStays.getAvailability.mockResolvedValue({ stayId: 'stay_test', blocked: [] });
    mockReviews.getReviews.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 12 });

    render(<StayDetailsContent slug="test-stay" searchParams={{}} />);

    // All sections should appear
    expect(await screen.findByTestId('gallery')).toBeInTheDocument();
    expect(screen.getByTestId('main')).toBeInTheDocument();
    expect(screen.getByTestId('reviews')).toBeInTheDocument();
    expect(screen.getByTestId('booking')).toBeInTheDocument();
  });

  it('passes real stay ID to availability and reviews fetchers', async () => {
    // WHY: The stale-closure bug — when availabilityResource.load() is called in the same
    // continuation as await stayResource.load(), React has not committed state yet, so a
    // fetcher closure reading stayResource.data sees null and returns the empty placeholder.
    // This test would FAIL with that broken pattern and PASS with the ref-based solution.
    const stay = makeStayDetail({ id: 'stay_real_id' });
    mockStays.getStayDetail.mockResolvedValue(stay);
    mockStays.getAvailability.mockResolvedValue({ stayId: 'stay_real_id', blocked: [] });
    mockReviews.getReviews.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 12 });

    render(<StayDetailsContent slug="test-stay" searchParams={{}} />);

    await screen.findByTestId('gallery');

    // Both dependent fetchers must have been called with the real stay ID, not ''
    expect(mockStays.getAvailability).toHaveBeenCalledWith('stay_real_id', {}, expect.anything());
    expect(mockReviews.getReviews).toHaveBeenCalledWith('stay_real_id', {}, expect.anything());
  });

  it('marks the section reviewable when the server lists THIS stay as one the user earned', async () => {
    // WHY: eligibility is looked up by stay id in the server's own feed. A version that
    // asked only "does the list have anything in it" would light the pointer on every
    // stay in the catalogue for anyone who has ever finished a trip.
    const stay = makeStayDetail({ id: 'stay_visited' });
    mockStays.getStayDetail.mockResolvedValue(stay);
    mockStays.getAvailability.mockResolvedValue({ stayId: stay.id, blocked: [] });
    mockReviews.getReviews.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 12 });
    mockMe.getReviewableStays.mockResolvedValue({
      items: [
        makeReviewableStay({ bookingId: 'bkg_elsewhere' }),
        makeReviewableStay({
          bookingId: 'bkg_here',
          stay: makeStayRef(makeStay({ id: stay.id })),
        }),
      ],
    });

    render(<StayDetailsContent slug="test-stay" searchParams={{}} />);

    expect(await screen.findByText('can-review')).toBeInTheDocument();
  });

  it('renders read-only when the reviewable feed fails', async () => {
    // WHY: the feed decides one sentence and has no error state of its own. A 401, a 500
    // and "you have not stayed here" must all reach the same screen — silence — because
    // an error box about a missing enhancement is worse than the missing enhancement.
    mockStays.getStayDetail.mockResolvedValue(makeStayDetail());
    mockStays.getAvailability.mockResolvedValue({ stayId: 'stay_test', blocked: [] });
    mockReviews.getReviews.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 12 });
    mockMe.getReviewableStays.mockRejectedValue(new ApiError(401, 'unauthorized', 'No session'));

    render(<StayDetailsContent slug="test-stay" searchParams={{}} />);

    expect(await screen.findByText('read-only')).toBeInTheDocument();
    // And the page itself is untouched by it.
    expect(screen.getByTestId('booking')).toBeInTheDocument();
    expect(screen.queryByText(/did not load/i)).not.toBeInTheDocument();
  });
});
