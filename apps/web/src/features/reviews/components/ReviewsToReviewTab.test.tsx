import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { makeReviewableStay, makeStay, makeStayRef } from '~/test/fixtures.ts';

import { ReviewsToReviewTab } from './ReviewsToReviewTab.tsx';

const useReviewsMock = vi.fn();

vi.mock('../context/Reviews.context.tsx', () => ({
  useReviews: () => useReviewsMock(),
}));

// The write flow has its own test; here it only needs to be present on each card.
vi.mock('./ReviewsWriteDialog.tsx', () => ({
  ReviewsWriteDialog: () => <button type="button">Write review</button>,
}));

function toReview(overrides: Record<string, unknown>) {
  return {
    toReview: { isFirstLoad: false, error: null, data: { items: [] }, load: vi.fn(), ...overrides },
    onReviewWritten: vi.fn(),
  };
}

describe('ReviewsToReviewTab', () => {
  it('shows the structural skeleton on first load, never a spinner', () => {
    // Skeletons are the anti-shift tool for an initial read; `useDelayedFlag` is the
    // anti-strobe tool for mutations. This surface only ever does the former.
    useReviewsMock.mockReturnValue(toReview({ isFirstLoad: true, data: null }));

    render(<ReviewsToReviewTab />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading your reviews.');
  });

  it('renders the error state with a retry that re-runs the same load', async () => {
    const load = vi.fn();
    useReviewsMock.mockReturnValue(toReview({ error: new Error('boom'), data: null, load }));

    render(<ReviewsToReviewTab />);

    expect(screen.getByRole('alert')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(load).toHaveBeenCalledOnce();
  });

  it('sends an empty tab somewhere useful instead of shrugging', () => {
    // Nothing to review is the state a new account is in. "Book your next trip" is the
    // only thing that can change it, so it is the empty state's action.
    useReviewsMock.mockReturnValue(toReview({}));

    render(<ReviewsToReviewTab />);

    expect(screen.getByText('No stays waiting on a review')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Book your next trip' })).toHaveAttribute(
      'href',
      '/stays',
    );
  });

  it('puts the trip dates on the card, not only inside the dialog', () => {
    // A returning traveller with two finished trips to the same city has to know WHICH
    // one they are being asked about before they click.
    useReviewsMock.mockReturnValue(
      toReview({
        data: { items: [makeReviewableStay({ checkIn: '2026-04-12', checkOut: '2026-04-16' })] },
      }),
    );

    render(<ReviewsToReviewTab />);

    expect(screen.getByText('Alfama Tile House')).toBeInTheDocument();
    expect(screen.getByText('You stayed 12 – 16 Apr 2026')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Write review' })).toBeInTheDocument();
  });

  it('keys cards by booking, so two trips to the same stay both get offered', () => {
    // Someone can return to a place they have not reviewed yet. Keying by stay would
    // collapse the two rows into one and quietly lose a review they are owed.
    const stay = makeStayRef(makeStay());

    useReviewsMock.mockReturnValue(
      toReview({
        data: {
          items: [
            makeReviewableStay({ bookingId: 'bkg_spring', stay }),
            makeReviewableStay({
              bookingId: 'bkg_autumn',
              stay,
              checkIn: '2026-09-01',
              checkOut: '2026-09-05',
            }),
          ],
        },
      }),
    );

    render(<ReviewsToReviewTab />);

    expect(screen.getAllByRole('button', { name: 'Write review' })).toHaveLength(2);
  });
});
