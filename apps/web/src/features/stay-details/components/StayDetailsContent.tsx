'use client';

import { notFound } from 'next/navigation';
import { useRef } from 'react';

import type {
  AvailabilityResponseType,
  ReviewableStaysResponseType,
  ReviewsResponseType,
} from '@calator/schemas/api';
import type { StayDetailModel } from '@calator/schemas/stay';
import { ApiError } from '@calator/sdk/errors';
import { getReviewableStays } from '@calator/sdk/me';
import { getReviews } from '@calator/sdk/reviews';
import { getAvailability, getStayDetail } from '@calator/sdk/stays';
import { FlexItem } from '@calator/ui/components/FlexItem';

import { StateError } from '~/features/common/components/StateError.tsx';
import { useAsyncResource } from '~/features/common/hooks/useAsyncResource.ts';
import { useInitialLoad } from '~/features/common/hooks/useInitialLoad.ts';

import { canReviewStay } from '../helpers/review-eligibility.helpers.ts';
import { StayDetailsBookingPanel } from './StayDetailsBookingPanel.tsx';
import { StayDetailsGallery } from './StayDetailsGallery.tsx';
import { StayDetailsMain } from './StayDetailsMain.tsx';
import { StayDetailsReviews } from './StayDetailsReviews.tsx';
import { StayDetailsSkeleton } from './StayDetailsSkeleton.tsx';

/**
 * The stay details page content. Deliberately a client component, not RSC: all domain
 * data crosses the wire through the SDK hitting `/api/*` (AGENTS.md, CSR by design).
 * The page itself is the thin shell; this is where the fetch orchestration lives.
 *
 * Four resources: the stay detail, its availability, its reviews, and the traveller's
 * reviewable stays. Fetched in one imperative flow at initial load, keyed off the slug
 * (a different slug is a different resource). Unknown slug → SDK throws 404 → turned into
 * Next's not-found rather than a generic error box.
 *
 * The fourth is the odd one out and is treated as such: it answers "may this person write
 * about this place", it decides one sentence, and it has NO error state. If it fails the
 * page renders exactly as it does for someone who has never been here — the pointer to
 * My Reviews is an enhancement, and an error box explaining that an enhancement did not
 * load is worse than the enhancement's absence.
 */

export interface StayDetailsContentProps {
  slug: string;
  searchParams: Record<string, string | string[] | undefined>;
}

export function StayDetailsContent({ slug, searchParams }: StayDetailsContentProps) {
  // Three resources, each with their own loading/error states
  const stayResource = useAsyncResource<StayDetailModel>((signal) => getStayDetail(slug, signal));

  // The stay ID must be read synchronously at the moment load() is invoked, NOT from
  // `stayResource.data` — that closure is stale until React commits and re-runs the
  // useEffect that refreshes the fetcher ref. A ref holding the loaded ID bridges the gap.
  const stayIdRef = useRef<string>('');

  const availabilityResource = useAsyncResource<AvailabilityResponseType>(async (signal) => {
    if (!stayIdRef.current) return { stayId: '', blocked: [] };
    return getAvailability(stayIdRef.current, {}, signal);
  });

  const reviewsResource = useAsyncResource<ReviewsResponseType>(async (signal) => {
    if (!stayIdRef.current) return { items: [], total: 0, page: 1, pageSize: 12 };
    return getReviews(stayIdRef.current, {}, signal);
  });

  const reviewableResource = useAsyncResource<ReviewableStaysResponseType>((signal) =>
    getReviewableStays(signal),
  );

  // Initial load: the stay first, then the two resources that need its id.
  useInitialLoad(async () => {
    // Not one of them — this feed is keyed on the SESSION, not the stay, so it does not
    // wait a round trip to learn an id it never sends.
    void reviewableResource.load();

    const stay = await stayResource.load();
    if (stay) {
      // Set the ref so the dependent fetchers can read the real stay ID
      stayIdRef.current = stay.id;
      // Only fetch dependent resources if the stay loaded successfully
      void Promise.all([availabilityResource.load(), reviewsResource.load()]);
    }
  }, [slug]);

  // 404 → app's not-found rather than a generic error
  if (stayResource.error instanceof ApiError && stayResource.error.status === 404) {
    notFound();
  }

  // First load skeleton
  if (stayResource.isFirstLoad) {
    return <StayDetailsSkeleton />;
  }

  // Error state (non-404). `error` is passed straight through, including when it is null
  // and the data simply never arrived: `StateError` takes `unknown` and `messageForError`
  // already falls through to a generic sentence, so manufacturing an `Error` here would
  // allocate one on every render to say exactly what the fallback says for free.
  if (stayResource.error || !stayResource.data) {
    return (
      <div className="container mx-auto px-4 py-8">
        <StateError
          error={stayResource.error}
          onRetry={stayResource.load}
          title="Stay details did not load"
        />
      </div>
    );
  }

  const stay = stayResource.data;

  return (
    /*
     * The bottom padding exists to clear the fixed booking bar, so it ends where the BAR
     * ends — `lg`, the breakpoint the bar's own `lg:hidden` uses. It said `md` before,
     * which left a 256px-wide window (768–1023px) where the bar was still on screen and
     * the room made for it had already been taken away. Nothing visibly broke there only
     * because `main`'s padding and the last review's own happened to add up to a little
     * more than the bar is tall — clearance by coincidence, which stops being clearance
     * the moment the price wraps to two lines.
     */
    <FlexItem direction="col" gap="lg" className="pb-24 lg:pb-8">
      <StayDetailsGallery images={stay.images} name={stay.name} />

      <div className="container mx-auto grid grid-cols-1 gap-8 px-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <StayDetailsMain stay={stay} />
          <StayDetailsReviews
            reviewsResource={reviewsResource}
            avgRating={stay.avgRating}
            reviewCount={stay.reviewCount}
            canReview={canReviewStay(reviewableResource.data?.items, stay.id)}
          />
        </div>

        <div className="lg:col-span-1">
          <StayDetailsBookingPanel
            stay={stay}
            availabilityResource={availabilityResource}
            searchParams={searchParams}
          />
        </div>
      </div>
    </FlexItem>
  );
}
