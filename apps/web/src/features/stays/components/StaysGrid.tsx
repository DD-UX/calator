'use client';

import type { StayModel } from '@calator/schemas/stay';
import { cn } from '@calator/ui/lib/cn';

import type { TripParamsType } from '~/features/common/helpers/search-params.helpers.ts';
import { StayCard } from '~/features/common/components/StayCard.tsx';

/**
 * The stays grid — 1 → 2 → 3 columns, responsive.
 *
 * Why this is extracted rather than inlined in the page: the grid and its skeleton are
 * coupled — they must render the same number of cards so the real and the placeholder
 * occupy identical space. Extracting both here means one change updates both, and a
 * test can verify they match.
 */

export interface StaysGridProps {
  stays: StayModel[];
  trip?: TripParamsType;
  className?: string;
}

export function StaysGrid({ stays, trip = {}, className }: StaysGridProps) {
  return (
    <div className={cn('grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3', className)}>
      {stays.map((stay) => (
        <StayCard key={stay.id} stay={stay} trip={trip} />
      ))}
    </div>
  );
}
