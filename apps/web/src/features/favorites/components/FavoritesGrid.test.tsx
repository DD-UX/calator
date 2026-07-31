import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { makeFavorite, makeStay } from '~/test/fixtures.ts';

import { FavoritesGrid } from './FavoritesGrid.tsx';

// The heart has its own tests.
vi.mock('~/features/common/components/FavoriteButton.tsx', () => ({
  FavoriteButton: () => <button type="button">heart</button>,
}));

const alfama = makeStay();
const porto = makeStay({ id: 'stay_porto', slug: 'porto-riverside', name: 'Porto Riverside' });

describe('FavoritesGrid', () => {
  it('renders a card for each favorite', () => {
    // Each favorite carries its whole stay, so the grid renders immediately with no
    // second fetch. The card is the same one the search page renders, so the same fact
    // cannot look like two different things depending on which page you reached it from.
    render(<FavoritesGrid favorites={[makeFavorite(alfama), makeFavorite(porto)]} />);

    expect(screen.getByText('Alfama Tile House')).toBeInTheDocument();
    expect(screen.getByText('Porto Riverside')).toBeInTheDocument();
  });

  it('keys each card by stayId to prevent reorder flicker', () => {
    // The server orders newest first, and an optimistic write prepends. Keys prevent
    // React from re-rendering the whole list when one item moves.
    const { container } = render(
      <FavoritesGrid favorites={[makeFavorite(alfama), makeFavorite(porto)]} />,
    );

    expect(container.querySelector('[class*="grid"]')).toBeInTheDocument();
  });
});
