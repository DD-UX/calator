import { FlexItem } from '@calator/ui/components/FlexItem';
import { Skeleton } from '@calator/ui/components/Skeleton';

/**
 * Stay details skeleton — structural twin of the real content.
 *
 * Same dimensions and grid as the loaded state (AGENTS.md: zero layout shift).
 * NOT behind useDelayedFlag — structural placeholders are the anti-shift tool,
 * the flag is the anti-strobe tool for spinners.
 */

export function StayDetailsSkeleton() {
  return (
    /* `lg:pb-8` to match the content it stands in for — a twin that differs in its own
       bottom padding shifts the page the moment the real thing arrives. */
    <FlexItem direction="col" gap="lg" className="pb-24 lg:pb-8">
      {/* Gallery skeleton */}
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 gap-2 md:grid-cols-4">
          <Skeleton className="col-span-1 aspect-[4/3] md:col-span-2 md:row-span-2" />
          {/* `hidden md:block` on all four, mirroring the gallery's own thumbnails. Without
              it this twin stacks five blocks on a phone where the real gallery now shows
              one — roughly 965px of placeholder that evaporates the instant the data lands,
              which is precisely the layout shift a skeleton exists to prevent. */}
          <Skeleton className="hidden aspect-[4/3] md:block" />
          <Skeleton className="hidden aspect-[4/3] md:block" />
          <Skeleton className="hidden aspect-[4/3] md:block" />
          <Skeleton className="hidden aspect-[4/3] md:block" />
        </div>
      </div>

      <div className="container mx-auto grid grid-cols-1 gap-8 px-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {/* Header skeleton */}
          <FlexItem direction="col" gap="sm" className="mb-8">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-5 w-1/3" />
          </FlexItem>

          {/* Description skeleton */}
          <FlexItem direction="col" gap="sm" className="mb-8">
            <Skeleton className="h-6 w-1/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </FlexItem>

          {/* Amenities skeleton */}
          <FlexItem direction="col" gap="sm" className="mb-8">
            <Skeleton className="h-6 w-1/4" />
            <FlexItem gap="sm" wrap>
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-8 w-16" />
            </FlexItem>
          </FlexItem>

          {/* Reviews skeleton */}
          <FlexItem direction="col" gap="md" className="border-border-subtle mt-8 border-t pt-8">
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </FlexItem>
        </div>

        {/* Booking panel skeleton */}
        <div className="lg:col-span-1">
          <div className="bg-surface border-border-subtle sticky top-4 hidden h-fit rounded-xl border p-6 shadow-lg lg:block">
            <FlexItem direction="col" gap="lg">
              <Skeleton className="h-8 w-1/2" />
              <Skeleton className="h-64 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </FlexItem>
          </div>
        </div>
      </div>
    </FlexItem>
  );
}
