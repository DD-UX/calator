import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { makeGuestReview } from '~/test/fixtures.ts';

import { ReviewsAboutYouTab } from './ReviewsAboutYouTab.tsx';

const useReviewsMock = vi.fn();

vi.mock('../context/Reviews.context.tsx', () => ({
  useReviews: () => useReviewsMock(),
}));

function aboutYou(overrides: Record<string, unknown>) {
  return {
    aboutYou: { isFirstLoad: false, error: null, data: { items: [] }, load: vi.fn(), ...overrides },
  };
}

describe('ReviewsAboutYouTab', () => {
  it('shows the structural skeleton on first load', () => {
    useReviewsMock.mockReturnValue(aboutYou({ isFirstLoad: true, data: null }));

    render(<ReviewsAboutYouTab />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading your reviews.');
  });

  it('renders the error state when the feed failed', () => {
    useReviewsMock.mockReturnValue(aboutYou({ error: new Error('boom'), data: null }));

    render(<ReviewsAboutYouTab />);

    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('explains what an empty tab means without inventing an action for it', () => {
    // There is nothing a user can do to make a host review them faster, so this empty
    // state deliberately has no button.
    useReviewsMock.mockReturnValue(aboutYou({}));

    render(<ReviewsAboutYouTab />);

    expect(screen.getByText('No host reviews yet')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('says who wrote these, because a tab headed "About you" reads both ways', () => {
    // Without the line, a screen of five-star reviews under "About you" is genuinely
    // ambiguous — the first reading is that these are reviews the user wrote, which is
    // the tab next door.
    useReviewsMock.mockReturnValue(aboutYou({ data: { items: [makeGuestReview()] } }));

    render(<ReviewsAboutYouTab />);

    expect(screen.getByText('Reviews hosts left about your stays.')).toBeInTheDocument();
    expect(screen.getByText(/watered the plants unasked/)).toBeInTheDocument();
  });

  it('links the stay that did the talking', () => {
    useReviewsMock.mockReturnValue(aboutYou({ data: { items: [makeGuestReview()] } }));

    render(<ReviewsAboutYouTab />);

    expect(screen.getByRole('link', { name: /Alfama Tile House/ })).toHaveAttribute(
      'href',
      '/stays/alfama-tile-house',
    );
  });
});
