import type { HTMLAttributes } from 'react';

import { cn } from '../../lib/cn.ts';

/**
 * Skeleton component — structural placeholder for loading states.
 *
 * WHEN TO USE:
 * First-load skeletons are structural-twin placeholders: same dimensions and
 * grid as the content they replace, so there is zero layout shift when the
 * real data arrives. They are NOT gated by useDelayedFlag — that hook is for
 * mutation spinners (the anti-strobe tool). Skeletons are the anti-shift tool.
 *
 * ACCESSIBILITY:
 * Skeletons are `aria-hidden="true"` because a screen reader announcing shimmer
 * boxes is noise. The loading state is announced by the container (e.g.
 * `aria-busy="true"` on the parent, or a visually-hidden "Loading..." heading),
 * not by each individual skeleton placeholder.
 *
 * REDUCED MOTION:
 * Under `prefers-reduced-motion`, the pulse animation stops. Motion-sensitive
 * users still see the placeholder structure (which prevents layout shift), but
 * without the perpetual pulsing that can be a distraction.
 */

/**
 * A named alias rather than an empty `interface … extends`: a skeleton adds
 * nothing to a div's props, and the extending form claims otherwise — it reads
 * as a shape with members that someone forgot to write. The name still earns
 * its place, because `SkeletonText` and `SkeletonCard` share it and the three
 * would drift apart as three separate inline annotations.
 */
export type SkeletonProps = HTMLAttributes<HTMLDivElement>;

export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'bg-surface-sunken animate-pulse rounded-md motion-reduce:animate-none',
        className,
      )}
      {...props}
    />
  );
}

/**
 * SkeletonText — a text-line placeholder with typical text height.
 *
 * Convenience helper for text loading states. Renders a skeleton bar with
 * `h-4` (typical small text height). Compose multiple to simulate paragraphs.
 */
export function SkeletonText({ className, ...props }: SkeletonProps) {
  return <Skeleton className={cn('h-4', className)} {...props} />;
}

/**
 * SkeletonCard — a card-shaped placeholder.
 *
 * Convenience helper for card-grid loading states. Renders a skeleton box
 * with typical card aspect ratio and rounded corners.
 */
export function SkeletonCard({ className, ...props }: SkeletonProps) {
  return <Skeleton className={cn('h-48 w-full rounded-lg', className)} {...props} />;
}
