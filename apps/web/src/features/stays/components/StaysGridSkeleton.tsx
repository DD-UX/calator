'use client';

import { cn } from '@calator/ui/lib/cn';

import { StayCardSkeleton } from '~/features/common/components/StayCard.tsx';

/**
 * The grid's structural twin, for first load.
 *
 * Same grid, same gap, same card aspect — so when the real cards arrive nothing on the
 * page moves.
 */

export interface StaysGridSkeletonProps {
  /** Number of skeleton cards to render. Defaults to 12 (one page). */
  count?: number;
  className?: string;
}

export function StaysGridSkeleton({ count = 12, className }: StaysGridSkeletonProps) {
  return (
    <div className={cn('grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3', className)}>
      {Array.from({ length: count }, (_, i) => (
        <StayCardSkeleton key={i} />
      ))}
    </div>
  );
}
