import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { REVIEW_STATUS } from '@calator/schemas/constants';

import { makeReviewWithStay } from '~/test/fixtures.ts';

import { ReviewsWrittenTab } from './ReviewsWrittenTab.tsx';

const useReviewsMock = vi.fn();

vi.mock('../context/Reviews.context.tsx', () => ({
  useReviews: () => useReviewsMock(),
}));

function written(overrides: Record<string, unknown>) {
  return {
    written: { isFirstLoad: false, error: null, data: { items: [] }, load: vi.fn(), ...overrides },
  };
}

describe('ReviewsWrittenTab', () => {
  it('shows the structural skeleton on first load', () => {
    useReviewsMock.mockReturnValue(written({ isFirstLoad: true, data: null }));

    render(<ReviewsWrittenTab />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading your reviews.');
  });

  it('renders the error state when the feed failed', () => {
    useReviewsMock.mockReturnValue(written({ error: new Error('boom'), data: null }));

    render(<ReviewsWrittenTab />);

    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('names held reviews in the empty state, so nobody thinks one went missing', () => {
    useReviewsMock.mockReturnValue(written({}));

    render(<ReviewsWrittenTab />);

    expect(screen.getByText('You have not written a review yet')).toBeInTheDocument();
    expect(screen.getByText(/held ones included/)).toBeInTheDocument();
  });

  it('renders the review with the stay it is about', () => {
    useReviewsMock.mockReturnValue(written({ data: { items: [makeReviewWithStay()] } }));

    render(<ReviewsWrittenTab />);

    expect(screen.getByRole('link', { name: /Alfama Tile House/ })).toHaveAttribute(
      'href',
      '/stays/alfama-tile-house',
    );
    expect(screen.getByText(/worth every step of it/)).toBeInTheDocument();
  });

  it('dates a review by the day it was WRITTEN, in the day it was stored', () => {
    // Two things at once. The date is the authoring date, not the trip's — the trip is
    // the previous tab's business. And it is narrowed from the timestamp before being
    // formatted, so a review written late in the UTC evening does not read as the next
    // day for a reader in Warsaw.
    useReviewsMock.mockReturnValue(
      written({ data: { items: [makeReviewWithStay({ createdAt: '2026-04-12T23:40:00.000Z' })] } }),
    );

    render(<ReviewsWrittenTab />);

    expect(screen.getByText('12 Apr 2026')).toBeInTheDocument();
  });

  it('marks a held review, because its author is the only person who can see it', () => {
    // A flagged review is absent from the stay's public list. Without this chip its author
    // concludes the app lost their writing and writes it again — which the endpoint then
    // refuses with "you already reviewed this place". The chip is what stops that loop.
    useReviewsMock.mockReturnValue(
      written({ data: { items: [makeReviewWithStay({ status: REVIEW_STATUS.flagged })] } }),
    );

    render(<ReviewsWrittenTab />);

    expect(screen.getByText('Held for review')).toBeInTheDocument();
  });

  it('leaves published reviews unmarked', () => {
    useReviewsMock.mockReturnValue(written({ data: { items: [makeReviewWithStay()] } }));

    render(<ReviewsWrittenTab />);

    expect(screen.queryByText('Held for review')).not.toBeInTheDocument();
  });
});
