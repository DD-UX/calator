import { describe, expect, it } from 'vitest';

import { makeReviewableStay, makeStay, makeStayRef } from '~/test/fixtures.ts';

import { canReviewStay } from './review-eligibility.helpers.ts';

const thisStay = makeStayRef();
const otherStay = makeStayRef(makeStay({ id: 'stay_other', slug: 'other' }));

describe('canReviewStay', () => {
  it('is true when the stay is in the reviewable list', () => {
    // WHY: the pointer to My Reviews is shown on exactly this answer.
    const reviewable = [
      makeReviewableStay({ bookingId: 'bkg_other', stay: otherStay }),
      makeReviewableStay({ stay: thisStay }),
    ];

    expect(canReviewStay(reviewable, thisStay.id)).toBe(true);
  });

  it('is false when the stay is not in the list', () => {
    // WHY: a trip the traveller never took is not an invitation to review it.
    expect(canReviewStay([makeReviewableStay({ stay: otherStay })], thisStay.id)).toBe(false);
  });

  it('is false for an empty list and for a list that never arrived', () => {
    // WHY: it fails CLOSED. The feed is an enhancement with no error state of its own, so
    // "the request failed" and "you are not eligible" must render identically — silence.
    expect(canReviewStay([], thisStay.id)).toBe(false);
    expect(canReviewStay(undefined, thisStay.id)).toBe(false);
  });
});
