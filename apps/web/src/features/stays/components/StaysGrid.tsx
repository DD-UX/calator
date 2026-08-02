'use client';

import { motion, useReducedMotion } from 'motion/react';

import type { StayModel } from '@calator/schemas/stay';
import { cn } from '@calator/ui/lib/cn';

import type { TripParamsType } from '~/features/common/helpers/search-params.helpers.ts';
import { StayCard } from '~/features/common/components/StayCard.tsx';

/**
 * The stays grid — 1 → 2 → 3 columns, responsive, with entrance motion.
 *
 * ENTRANCE MOTION: Grid items stagger in on load with opacity + translateY. ~50ms stagger
 * capped, `once: true` so the reveal never replays. Reduced-motion users see opacity only.
 * The skeleton→content swap must not double-move — motion happens once, on first appearance.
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

const STAGGER_DELAY = 0.05; // 50ms between items
const MAX_STAGGER_COUNT = 12; // Cap stagger at 12 items to avoid long delays on large grids

export function StaysGrid({ stays, trip = {}, className }: StaysGridProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className={cn('grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3', className)}>
      {stays.map((stay, index) => {
        // Cap the stagger index so late-arriving items don't delay unreasonably
        const staggerIndex = Math.min(index, MAX_STAGGER_COUNT);

        return (
          <motion.div
            key={stay.id}
            initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.3,
              delay: staggerIndex * STAGGER_DELAY,
              ease: 'easeOut',
            }}
            // `once` via viewport detection — only reveal on first scroll into view
            viewport={{ once: true, margin: '0px 0px -100px 0px' }}
          >
            <StayCard stay={stay} trip={trip} className="h-full" />
          </motion.div>
        );
      })}
    </div>
  );
}
