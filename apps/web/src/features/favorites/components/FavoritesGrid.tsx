import type { FavoriteWithStayModel } from '@calator/schemas/favorite';

import { StayCard } from '~/features/common/components/StayCard.tsx';

/**
 * The responsive grid of stay cards — the same card the search page renders.
 *
 * A card and the page it sits on can never disagree about a stay because they both read
 * from `FavoritesProvider`, and the server returns the whole stay with each favorite row.
 * The heart inside `StayCard` already calls `remove()` through the context, so removing a
 * favorite is one click, and if it leaves the list empty the parent checks the length and
 * shows the empty state without a reload.
 */

export interface FavoritesGridProps {
  favorites: readonly FavoriteWithStayModel[];
}

export function FavoritesGrid({ favorites }: FavoritesGridProps) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {favorites.map((favorite) => (
        <StayCard key={favorite.stayId} stay={favorite.stay} />
      ))}
    </div>
  );
}
