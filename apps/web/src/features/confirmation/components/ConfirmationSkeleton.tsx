'use client';

import { FlexItem } from '@calator/ui/components/FlexItem';
import { Skeleton, SkeletonText } from '@calator/ui/components/Skeleton';

/**
 * Structural twin of the confirmation content — same dimensions, same blocks, zero layout
 * shift when the real thing lands.
 *
 * First-load skeletons do NOT use `useDelayedFlag` (AGENTS.md — structural placeholders are
 * the anti-shift tool, the flag is the anti-strobe tool).
 */

export function ConfirmationSkeleton() {
  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <FlexItem direction="col" gap="lg">
        {/* Success banner skeleton */}
        <FlexItem
          direction="col"
          align="center"
          gap="md"
          className="bg-surface-raised border-border-subtle rounded-lg border px-6 py-8"
        >
          <Skeleton className="size-12 rounded-full" />
          <SkeletonText className="w-48" />
          <SkeletonText className="w-64" />
          <Skeleton className="h-12 w-56 rounded-lg" />
        </FlexItem>

        {/* Summary skeleton */}
        <FlexItem
          direction="col"
          gap="md"
          className="bg-surface-raised border-border-subtle rounded-lg border p-6"
        >
          <FlexItem align="center" justify="between" className="mb-2">
            <SkeletonText className="w-32" />
            <Skeleton className="h-6 w-20 rounded-md" />
          </FlexItem>

          {/* Stay card skeleton */}
          <FlexItem gap="md">
            <Skeleton className="size-20 shrink-0 rounded-md" />
            <FlexItem direction="col" gap="xs" grow>
              <SkeletonText className="w-40" />
              <SkeletonText className="w-32" />
            </FlexItem>
          </FlexItem>

          <div className="border-border my-4 border-t" />

          {/* Summary rows skeleton */}
          <FlexItem direction="col" gap="sm">
            {Array.from({ length: 6 }).map((_, i) => (
              <FlexItem key={i} justify="between" gap="md">
                <SkeletonText className="w-24" />
                <SkeletonText className="w-32" />
              </FlexItem>
            ))}
          </FlexItem>

          <div className="border-border my-4 border-t" />

          {/* Price breakdown skeleton */}
          <FlexItem direction="col" gap="sm">
            <SkeletonText className="mb-1 w-28" />
            {Array.from({ length: 3 }).map((_, i) => (
              <FlexItem key={i} justify="between" gap="md">
                <SkeletonText className="w-32" />
                <SkeletonText className="w-20" />
              </FlexItem>
            ))}
            <div className="border-border my-2 border-t" />
            <FlexItem justify="between" gap="md">
              <SkeletonText className="w-28" />
              <SkeletonText className="w-24" />
            </FlexItem>
          </FlexItem>
        </FlexItem>

        {/* Demo note skeleton */}
        <Skeleton className="h-16 rounded-lg" />

        {/* Actions skeleton */}
        <FlexItem gap="sm" wrap className="mt-4">
          <Skeleton className="h-10 flex-1 rounded-md" />
          <Skeleton className="h-10 flex-1 rounded-md" />
        </FlexItem>
      </FlexItem>
    </div>
  );
}
