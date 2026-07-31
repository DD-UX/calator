import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { makeStay } from '~/test/fixtures.ts';

import { StayCard, StayCardSkeleton } from './StayCard.tsx';

// The heart has its own file and its own tests; here it is only in the way, and mounting
// it would drag the favorites context into a test about a card.
vi.mock('./FavoriteButton.tsx', () => ({
  FavoriteButton: () => <button type="button">heart</button>,
}));

describe('StayCard', () => {
  it('gives the whole card exactly one tab stop', () => {
    render(<StayCard stay={makeStay()} />);

    // The card is a surface containing ONE anchor, stretched over itself with `after:`.
    // Making the card clickable too would put a second interactive element around a heart
    // that is already interactive, and a keyboard user would tab through a grid twice.
    const links = screen.getAllByRole('link');

    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAccessibleName('Alfama Tile House');
  });

  it('labels the average as an average instead of dressing it up as a rating', () => {
    render(<StayCard stay={makeStay({ avgRating: 4.3, reviewCount: 14 })} />);

    // Individual ratings are integers 1–5; `avgRating` is an aggregate. Printing "4.3"
    // beside four-and-a-bit stars with no word for it conflates the two — the domain
    // error this codebase names explicitly.
    expect(screen.getByText(/4\.3 avg · 14 reviews/)).toBeInTheDocument();
  });

  it('says "review" once and "reviews" otherwise', () => {
    const { rerender } = render(<StayCard stay={makeStay({ reviewCount: 1 })} />);
    expect(screen.getByText(/1 review$/)).toBeInTheDocument();

    rerender(<StayCard stay={makeStay({ reviewCount: 2 })} />);
    expect(screen.getByText(/2 reviews$/)).toBeInTheDocument();
  });

  it('prices per night from integer cents', () => {
    render(<StayCard stay={makeStay({ nightlyPriceCents: 12_000 })} />);

    expect(screen.getByText(/€120/)).toBeInTheDocument();
    expect(screen.getByText(/night/)).toBeInTheDocument();
  });

  it('carries the chosen dates and party size into the details link', () => {
    // Continuity is the whole reason `trip` exists: someone who picked dates on /stays
    // should not be greeted by an empty calendar on the details page.
    render(
      <StayCard
        stay={makeStay({ slug: 'alfama-tile-house' })}
        trip={{ checkIn: '2026-04-12', checkOut: '2026-04-16', guests: '2' }}
      />,
    );

    expect(screen.getByRole('link')).toHaveAttribute(
      'href',
      '/stays/alfama-tile-house?checkIn=2026-04-12&checkOut=2026-04-16&guests=2',
    );
  });

  it('links to the bare details page when no trip was chosen', () => {
    render(<StayCard stay={makeStay({ slug: 'alfama-tile-house' })} />);

    // No empty `?` — a trailing question mark makes two URLs for one page, which the
    // back button and any cache treat as different.
    expect(screen.getByRole('link')).toHaveAttribute('href', '/stays/alfama-tile-house');
  });

  it('titles the stay at h2 or lower, never h1', () => {
    render(<StayCard stay={makeStay()} />);

    // `<h1>` is the brand's. A grid of cards must not contain twenty of them.
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3 })).toBeInTheDocument();
  });
});

describe('StayCardSkeleton', () => {
  it('is hidden from assistive tech — it is a shape, not information', () => {
    const { container } = render(<StayCardSkeleton />);

    expect(container.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThan(0);
  });

  it('keeps the same image ratio as the card, so nothing moves when the real one arrives', () => {
    // The one job of a structural twin. If this class drifts from `StayCard`, the grid
    // jumps on every first load and no test would otherwise notice.
    const { container } = render(<StayCardSkeleton />);

    expect(container.querySelector('.aspect-\\[4\\/3\\]')).not.toBeNull();
  });
});
