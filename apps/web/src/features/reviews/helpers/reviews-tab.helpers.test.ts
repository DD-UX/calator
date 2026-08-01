import { describe, expect, it } from 'vitest';

import { DEFAULT_REVIEWS_TAB, REVIEWS_TAB } from '../constants/reviews-tab.constants.ts';
import { parseReviewsTab, reviewsTabSearchParams } from './reviews-tab.helpers.ts';

describe('parseReviewsTab', () => {
  it('reads a tab the map knows', () => {
    expect(parseReviewsTab(new URLSearchParams('tab=written'))).toBe(REVIEWS_TAB.written);
    expect(parseReviewsTab(new URLSearchParams('tab=about-you'))).toBe(REVIEWS_TAB.aboutYou);
  });

  it('falls back to the default when the parameter is missing', () => {
    expect(parseReviewsTab(new URLSearchParams())).toBe(DEFAULT_REVIEWS_TAB);
  });

  it('falls back rather than erroring on a value nobody could have meant', () => {
    // A URL is user-editable; `?tab=` is a boundary, not a promise.
    expect(parseReviewsTab(new URLSearchParams('tab=nonsense'))).toBe(DEFAULT_REVIEWS_TAB);
    expect(parseReviewsTab(new URLSearchParams('tab='))).toBe(DEFAULT_REVIEWS_TAB);
  });
});

describe('reviewsTabSearchParams', () => {
  it('writes a non-default tab into the query string', () => {
    const next = reviewsTabSearchParams(new URLSearchParams(), REVIEWS_TAB.aboutYou);

    expect(next.toString()).toBe('tab=about-you');
  });

  it('omits the default tab so one screen has one address', () => {
    const next = reviewsTabSearchParams(new URLSearchParams('tab=written'), DEFAULT_REVIEWS_TAB);

    expect(next.has('tab')).toBe(false);
    expect(next.toString()).toBe('');
  });

  it('keeps every other parameter it was handed', () => {
    const next = reviewsTabSearchParams(new URLSearchParams('from=stays'), REVIEWS_TAB.written);

    expect(next.get('from')).toBe('stays');
    expect(next.get('tab')).toBe('written');
  });

  it('round-trips through the parser', () => {
    for (const tab of Object.values(REVIEWS_TAB)) {
      const params = reviewsTabSearchParams(new URLSearchParams(), tab);

      expect(parseReviewsTab(params)).toBe(tab);
    }
  });

  it('does not mutate the params it was given', () => {
    const original = new URLSearchParams('tab=written');

    reviewsTabSearchParams(original, REVIEWS_TAB.aboutYou);

    expect(original.get('tab')).toBe('written');
  });
});
