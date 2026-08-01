import type { ReviewsTabType } from '../constants/reviews-tab.constants.ts';
import {
  DEFAULT_REVIEWS_TAB,
  REVIEWS_TAB_PARAM,
  ReviewsTabSchema,
} from '../constants/reviews-tab.constants.ts';

/**
 * The `?tab=` parameter, read as a boundary rather than trusted as a string.
 *
 * A URL is user-editable and arrives from bookmarks, shared links and typos, so this is a
 * boundary crossing and gets `safeParse`d like every other one. `?tab=nonsense` falls back
 * to the default rather than erroring, for the same reason a bad `maxPrice` does not throw
 * the whole search away: nobody deep-links a broken tab on purpose, and an error screen is
 * a worse answer than the page they asked for.
 */
export function parseReviewsTab(params: URLSearchParams): ReviewsTabType {
  const result = ReviewsTabSchema.safeParse(params.get(REVIEWS_TAB_PARAM));

  return result.success ? result.data : DEFAULT_REVIEWS_TAB;
}

/**
 * The query string for a given tab, preserving whatever else was in the URL.
 *
 * Built from the CURRENT params rather than from scratch so that a future parameter on
 * this page — a filter, a highlighted review id — is not silently dropped every time
 * somebody switches tabs.
 *
 * The default tab is written as an ABSENT parameter, not `?tab=to-review`. `/reviews` and
 * `/reviews?tab=to-review` would otherwise be two URLs for one screen, which costs
 * sharing, history and any future cache a canonical address.
 */
export function reviewsTabSearchParams(
  params: URLSearchParams,
  tab: ReviewsTabType,
): URLSearchParams {
  const next = new URLSearchParams(params);

  if (tab === DEFAULT_REVIEWS_TAB) {
    next.delete(REVIEWS_TAB_PARAM);
  } else {
    next.set(REVIEWS_TAB_PARAM, tab);
  }

  return next;
}
