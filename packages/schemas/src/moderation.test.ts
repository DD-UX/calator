import { describe, expect, it } from 'vitest';

import { REVIEW_STATUS } from './constants.ts';
import { moderateReviewBody, MODERATION_REASON } from './moderation.ts';

describe('moderateReviewBody', () => {
  it('publishes an ordinary review', () => {
    const verdict = moderateReviewBody(
      'The balcony caught the morning sun and the host left figs on the counter. We slept well.',
    );
    expect(verdict.status).toBe(REVIEW_STATUS.published);
  });

  it('publishes a critical review — negative is not the same as abusive', () => {
    const verdict = moderateReviewBody(
      'Thin walls, and the shower ran cold twice. The location is good but I would not book again.',
    );
    expect(verdict.status).toBe(REVIEW_STATUS.published);
  });

  it('flags blocklisted terms regardless of case', () => {
    expect(moderateReviewBody('total SCAM, do not book').reason).toBe(MODERATION_REASON.blocklist);
    expect(moderateReviewBody('free money if you click here').status).toBe(REVIEW_STATUS.flagged);
  });

  it('flags two or more links', () => {
    const verdict = moderateReviewBody('Great! See https://a.example and https://b.example');
    expect(verdict.reason).toBe(MODERATION_REASON.linkfarm);
  });

  it('allows a single link', () => {
    expect(moderateReviewBody('Photos here: https://a.example — the terrace is real.').status).toBe(
      REVIEW_STATUS.published,
    );
  });

  it('flags sustained shouting', () => {
    const verdict = moderateReviewBody('ABSOLUTELY THE WORST PLACE I HAVE EVER STAYED IN, EVER');
    expect(verdict.reason).toBe(MODERATION_REASON.shouting);
  });

  it('does not flag short emphatic text — "WOW" is not shouting, it is short', () => {
    expect(moderateReviewBody('WOW. Loved it.').status).toBe(REVIEW_STATUS.published);
  });

  it('does not flag prose that merely contains acronyms', () => {
    expect(
      moderateReviewBody('The WiFi was fast and the A/C worked. USB ports by the bed, too.').status,
    ).toBe(REVIEW_STATUS.published);
  });
});
