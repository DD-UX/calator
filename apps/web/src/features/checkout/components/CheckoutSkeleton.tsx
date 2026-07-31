import { FlexItem } from '@calator/ui/components/FlexItem';

/**
 * Checkout skeleton — structural twin of the checkout form while loading.
 *
 * Same grid and dimensions as the loaded content (two-column from lg), zero layout shift.
 * First-load skeletons do NOT use `useDelayedFlag` — they are the anti-shift tool, not the
 * anti-strobe tool (AGENTS.md).
 *
 * The outer wrapper is `container mx-auto px-4 py-8` character-for-character from
 * `CheckoutContent`'s form element, and the boxes carry the same `border-border-subtle
 * rounded-xl border p-6`. A skeleton whose width or box metrics differ from the content it
 * stands in for shifts the page the instant the stay arrives — the one thing a structural
 * twin exists to prevent.
 */

export function CheckoutSkeleton() {
  return (
    <div className="container mx-auto px-4 py-8">
      <FlexItem direction="col" gap="lg" className="lg:flex-row lg:items-start">
        {/* Left column skeleton */}
        <FlexItem direction="col" gap="md" className="lg:flex-1">
          <div className="bg-ink/10 h-8 w-64 animate-pulse rounded" />

          {/* Guest details skeleton */}
          <FlexItem direction="col" gap="md" className="border-border-subtle rounded-xl border p-6">
            <div className="bg-ink/10 h-6 w-32 animate-pulse rounded" />
            <div className="bg-ink/10 h-10 w-full animate-pulse rounded" />
            <div className="bg-ink/10 h-10 w-full animate-pulse rounded" />
          </FlexItem>

          {/* Payment skeleton */}
          <FlexItem direction="col" gap="md" className="border-border-subtle rounded-xl border p-6">
            <div className="bg-ink/10 h-6 w-24 animate-pulse rounded" />
            <div className="bg-ink/10 h-10 w-full animate-pulse rounded" />
            <FlexItem gap="md">
              <div className="bg-ink/10 h-10 flex-1 animate-pulse rounded" />
              <div className="bg-ink/10 h-10 flex-1 animate-pulse rounded" />
            </FlexItem>
          </FlexItem>

          {/* Submit button skeleton */}
          <div className="bg-ink/10 h-12 w-full animate-pulse rounded-md" />
        </FlexItem>

        {/* Right column skeleton */}
        <FlexItem
          direction="col"
          gap="md"
          className="border-border-subtle rounded-xl border p-6 lg:w-96"
        >
          <div className="bg-ink/10 h-6 w-40 animate-pulse rounded" />
          <div className="bg-ink/10 h-20 w-full animate-pulse rounded-lg" />
          <div className="bg-ink/10 h-16 w-full animate-pulse rounded" />
          <div className="bg-ink/10 h-24 w-full animate-pulse rounded" />
        </FlexItem>
      </FlexItem>
    </div>
  );
}
