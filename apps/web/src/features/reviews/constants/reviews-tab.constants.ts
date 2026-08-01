import { z } from 'zod';

/**
 * Three tabs, and the address bar is the answer to "which one".
 *
 * A `useState` here would compile and demo fine and be wrong for the same reason the
 * applied search state lives in the URL: someone who wrote a review and wants to show a
 * friend has nothing to send, the back button leaves the page instead of the tab, and a
 * refresh silently returns to "To review" from wherever they were. The tab is where you
 * are, so it belongs in the thing that says where you are.
 *
 * Values are kebab-case because they are read by humans in a URL, and they are written
 * exactly once here — the map exists so no component ever spells `'about-you'` again.
 */
export const REVIEWS_TAB = {
  toReview: 'to-review',
  written: 'written',
  aboutYou: 'about-you',
} as const;

export const ReviewsTabSchema = z.enum(Object.values(REVIEWS_TAB));
export type ReviewsTabType = z.infer<typeof ReviewsTabSchema>;

/** The query-string key the tab travels in. */
export const REVIEWS_TAB_PARAM = 'tab';

/**
 * "To review" is the default because it is the only tab with anything to DO in it. The
 * other two are records; this one is an invitation, and a page that opens on the invitation
 * is a page that gets used.
 */
export const DEFAULT_REVIEWS_TAB: ReviewsTabType = REVIEWS_TAB.toReview;

/**
 * The visible label for each tab, next to the value it labels.
 *
 * `Record` over the tab type, so a fourth tab fails to compile here rather than rendering
 * a bare slug in the tab strip.
 */
export const REVIEWS_TAB_LABEL: Record<ReviewsTabType, string> = {
  [REVIEWS_TAB.toReview]: 'To review',
  [REVIEWS_TAB.written]: 'Written',
  [REVIEWS_TAB.aboutYou]: 'About you',
};
