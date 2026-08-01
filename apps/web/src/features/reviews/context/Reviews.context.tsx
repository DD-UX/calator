'use client';

import type { PropsWithChildren } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createContext, useCallback, useContext, useMemo } from 'react';

import type {
  MyGuestReviewsResponseType,
  MyReviewsResponseType,
  ReviewableStaysResponseType,
} from '@calator/schemas/api';
import { getMyGuestReviews, getMyReviews, getReviewableStays } from '@calator/sdk/me';

import type { AsyncResourceType } from '~/features/common/types/async-resource.types.ts';
import { ROUTES } from '~/features/common/constants/routes.constants.ts';
import { useAsyncResource } from '~/features/common/hooks/useAsyncResource.ts';
import { useInitialLoad } from '~/features/common/hooks/useInitialLoad.ts';

import type { ReviewsTabType } from '../constants/reviews-tab.constants.ts';
import { ReviewsTabSchema } from '../constants/reviews-tab.constants.ts';
import { parseReviewsTab, reviewsTabSearchParams } from '../helpers/reviews-tab.helpers.ts';

/**
 * The three feeds behind My Reviews, and the tab that says which one you are looking at.
 *
 * ALL THREE LOAD AT ONCE, on mount, and that is a choice rather than an oversight. The
 * alternative — fetch a tab the first time it is opened — buys one saved request on the
 * first visit and pays for it with a spinner every time somebody flicks between tabs to
 * compare "what I owe" against "what I wrote". Three small unpaginated reads of one
 * person's own records are cheap; a tab strip that stutters is not. They go out in
 * parallel, so the page is ready when the slowest one lands, not the sum of them.
 *
 * The tab lives in the URL, not in state — see `reviews-tab.constants.ts` for why. That
 * makes the context's job here purely translation: read the address, and write it when
 * somebody clicks. There is no second copy of "current tab" anywhere, so the address bar
 * and the highlighted tab cannot drift.
 *
 * `onReviewWritten` is the imperative refresh the write dialog calls, and it refreshes
 * exactly TWO of the three feeds: the stay just reviewed has to leave "To review" and
 * appear in "Written". "About you" is written by hosts and cannot have changed, so
 * re-reading it would be a request whose answer is known in advance. No full reload, and
 * no effect watching a counter to notice a write happened — the write knows.
 */

export interface ReviewsContextType {
  tab: ReviewsTabType;

  /**
   * Takes a bare `string` because that is what Radix Tabs hands its `onValueChange`. The
   * parsing happens here, once, rather than at the callsite — a component should not have
   * to know that a tab id is a validated value.
   */
  selectTab: (value: string) => void;

  toReview: AsyncResourceType<ReviewableStaysResponseType>;
  written: AsyncResourceType<MyReviewsResponseType>;
  aboutYou: AsyncResourceType<MyGuestReviewsResponseType>;

  /** Called by the write flow once the server has accepted a review. */
  onReviewWritten: () => Promise<void>;
}

const ReviewsContext = createContext<ReviewsContextType | null>(null);

export function useReviews(): ReviewsContextType {
  const context = useContext(ReviewsContext);

  if (!context) {
    throw new Error('useReviews must be used inside <ReviewsProvider>.');
  }

  return context;
}

export function ReviewsProvider({ children }: PropsWithChildren) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const tab = parseReviewsTab(new URLSearchParams(searchParams.toString()));

  const toReview = useAsyncResource<ReviewableStaysResponseType>(getReviewableStays);
  const written = useAsyncResource<MyReviewsResponseType>(getMyReviews);
  const aboutYou = useAsyncResource<MyGuestReviewsResponseType>(getMyGuestReviews);

  const { load: loadToReview } = toReview;
  const { load: loadWritten } = written;
  const { load: loadAboutYou } = aboutYou;

  // The one sanctioned effect: this screen's single initial fetch. Empty dependencies —
  // switching tabs must NOT refetch, because the tab is a view over data already held,
  // and re-reading three feeds on every click of a tab strip is the thing this page was
  // built to avoid.
  useInitialLoad(() => {
    void Promise.all([loadToReview(), loadWritten(), loadAboutYou()]);
  });

  const selectTab = useCallback(
    (value: string) => {
      // Parsed, not cast. Radix's `onValueChange` is typed `string` and the tab ids are
      // strings we wrote ourselves, so a cast would be right today and silently wrong the
      // first time a `TabsTrigger` is added with a typo'd value — which would then push a
      // URL no parser accepts and bounce the user back to the default tab with no error.
      const parsed = ReviewsTabSchema.safeParse(value);

      if (!parsed.success) return;

      const next = reviewsTabSearchParams(
        new URLSearchParams(searchParams.toString()),
        parsed.data,
      );
      const query = next.toString();

      // `push`, so the back button walks back through the tabs somebody actually visited
      // — the same reading of history that the applied search state on `/stays` uses.
      // `scroll: false`, because switching tabs is not arriving somewhere new and yanking
      // the viewport to the top of a page you are already reading is disorienting.
      router.push(query ? `${ROUTES.reviews}?${query}` : ROUTES.reviews, { scroll: false });
    },
    [router, searchParams],
  );

  const onReviewWritten = useCallback(async () => {
    await Promise.all([loadToReview(), loadWritten()]);
  }, [loadToReview, loadWritten]);

  const value = useMemo<ReviewsContextType>(
    () => ({ tab, selectTab, toReview, written, aboutYou, onReviewWritten }),
    [tab, selectTab, toReview, written, aboutYou, onReviewWritten],
  );

  return <ReviewsContext.Provider value={value}>{children}</ReviewsContext.Provider>;
}
