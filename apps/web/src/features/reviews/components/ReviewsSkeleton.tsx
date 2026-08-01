import { Card, CardBody } from '@calator/ui/components/Card';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { Skeleton } from '@calator/ui/components/Skeleton';
import { cn } from '@calator/ui/lib/cn';

import { REVIEWS_STAY_LINE_THUMBNAIL } from './ReviewsStayLine.tsx';

/**
 * The structural twin of a review row — same card, same 56px thumbnail, same two lines of
 * heading, so the real rows land without moving anything.
 *
 * `rows` defaults to 3 rather than filling the viewport: these are one person's own
 * records, and a wall of eight placeholders promises a list most users will not have.
 * Over-promising in a skeleton is its own kind of layout shift — the page shrinks when the
 * truth arrives.
 *
 * `aria-hidden` with a live "Loading" for the screen reader: eight decorative grey blocks
 * announced one by one is noise, and the one useful sentence is that something is coming.
 */

export interface ReviewsSkeletonProps {
  rows?: number;
}

export function ReviewsSkeleton({ rows = 3 }: ReviewsSkeletonProps) {
  return (
    <>
      <p role="status" className="sr-only">
        Loading your reviews.
      </p>
      <FlexItem direction="col" gap="md" aria-hidden="true">
        {Array.from({ length: rows }).map((_, index) => (
          <Card key={index}>
            <CardBody>
              <FlexItem direction="col" gap="md">
                <FlexItem align="center" gap="sm">
                  <Skeleton className={cn(REVIEWS_STAY_LINE_THUMBNAIL, 'shrink-0 rounded-lg')} />
                  <FlexItem direction="col" gap="xs" className="min-w-0 flex-1">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-24" />
                  </FlexItem>
                </FlexItem>
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-4/5" />
              </FlexItem>
            </CardBody>
          </Card>
        ))}
      </FlexItem>
    </>
  );
}
