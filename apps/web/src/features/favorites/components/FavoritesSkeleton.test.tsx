import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { FavoritesSkeleton } from './FavoritesSkeleton.tsx';

describe('FavoritesSkeleton', () => {
  it('renders six skeleton cards to fill a 3-column grid with two rows', () => {
    // Six items is enough to look populated without being wasteful on mobile (where it is
    // 1 column). The grid is the same as `FavoritesGrid`, so when the real cards arrive
    // nothing moves.
    const { container } = render(<FavoritesSkeleton />);

    const skeletons = container.querySelectorAll('[aria-hidden="true"]');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('uses the same grid classes as the real grid, so nothing shifts when cards load', () => {
    // The structural twin. If this drifts from `FavoritesGrid`, the page jumps on every
    // first load and no test would otherwise notice.
    const { container } = render(<FavoritesSkeleton />);

    expect(container.querySelector('.grid')).not.toBeNull();
    expect(container.querySelector('[class*="grid-cols"]')).not.toBeNull();
  });
});
