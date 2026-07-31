import { StayCardSkeleton } from '~/features/common/components/StayCard.tsx';

/**
 * The structural twin of the favorites grid — same card dimensions, same grid, zero
 * layout shift when the real cards arrive.
 *
 * Renders 6 skeletons by default, which fills a 3-column grid with two rows — enough to
 * look populated without being wasteful on mobile (where it is 1 column, so 6 items
 * scroll).
 */

export function FavoritesSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <StayCardSkeleton key={index} />
      ))}
    </div>
  );
}
