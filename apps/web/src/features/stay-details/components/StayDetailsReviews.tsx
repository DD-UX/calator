'use client';

import { MessageSquare, PenLine } from 'lucide-react';
import Link from 'next/link';

import type { ReviewsResponseType } from '@calator/schemas/api';
import type { StayModel } from '@calator/schemas/stay';
import { REVIEW_STATUS } from '@calator/schemas/constants';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { StarRating } from '@calator/ui/components/StarRating';

import type { AsyncResourceType } from '~/features/common/types/async-resource.types.ts';
import { StateEmpty } from '~/features/common/components/StateEmpty.tsx';
import { StateError } from '~/features/common/components/StateError.tsx';
import { ROUTES } from '~/features/common/constants/routes.constants.ts';
import { formatTimestamp } from '~/features/common/helpers/date.helpers.ts';

/**
 * What other travellers said. Read-only, deliberately and permanently.
 *
 * This section used to carry a write form, and the form was a lie: it was shown to
 * everyone who opened the page, including people who had never been here, and it existed
 * on the one screen where the app is trying to SELL the stay. A review box under the
 * price is an invitation to write about a place you are still deciding on.
 *
 * Writing now happens in one place — `/reviews`, against the list of stays the server
 * says you have earned — so there is exactly one way in and it cannot be reached by
 * someone who has not stayed. All this page does for an eligible traveller is point.
 *
 * Published reviews only; flagged reviews are never shown (AGENTS.md, moderation rule).
 * Each rating here is an INTEGER 1–5 rendered with StarRating — not the decimal average
 * in the line above the list, which is labelled as an average for exactly that reason.
 */

export interface StayDetailsReviewsProps {
  reviewsResource: AsyncResourceType<ReviewsResponseType>;
  avgRating: StayModel['avgRating'];
  reviewCount: StayModel['reviewCount'];
  /**
   * Has this traveller earned a review of this stay? Decided by the server's
   * reviewable-stays feed, not re-derived here — see `canReviewStay`.
   */
  canReview: boolean;
}

export function StayDetailsReviews({
  reviewsResource,
  avgRating,
  reviewCount,
  canReview,
}: StayDetailsReviewsProps) {
  const { data, error, load } = reviewsResource;

  return (
    <FlexItem direction="col" gap="lg" className="border-border-subtle mt-8 border-t pt-8">
      <div>
        <h3 className="text-ink mb-1 text-2xl font-semibold">Reviews</h3>
        {reviewCount > 0 && (
          <p className="text-ink-muted text-sm">
            {avgRating.toFixed(1)} average from {reviewCount}{' '}
            {reviewCount === 1 ? 'review' : 'reviews'}
          </p>
        )}
      </div>

      {/*
        The pointer, and nothing more. It arrives with its own fetch, so it appears a beat
        after the list — acceptable for one quiet line below the fold, and the alternative
        is holding the whole reviews section back on a request it does not need.
      */}
      {canReview && (
        <FlexItem
          align="center"
          gap="sm"
          className="border-border-subtle bg-surface-raised rounded-lg border px-4 py-3"
        >
          <PenLine
            className="text-ink-muted size-4 shrink-0"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <p className="text-ink-muted text-sm">
            You stayed here — write your review from{' '}
            <Link
              href={ROUTES.reviews}
              className="text-ink font-medium underline underline-offset-2"
            >
              My Reviews
            </Link>
            .
          </p>
        </FlexItem>
      )}

      {/*
        Error state. `level={4}`: this is the deepest state block in the app — the page's h2 is the
        stay's name, this section's h3 is "Reviews", and the failure belongs under both.
      */}
      {error && <StateError error={error} onRetry={load} title="Reviews did not load" level={4} />}

      {/* Reviews list */}
      {!error && data && data.items.length > 0 && (
        <FlexItem direction="col" gap="md">
          {data.items
            .filter((review) => review.status === REVIEW_STATUS.published)
            .map((review) => (
              <div key={review.id} className="border-border-subtle border-b pb-4 last:border-b-0">
                <FlexItem direction="col" gap="sm">
                  {/* Author and rating */}
                  <FlexItem justify="between" align="start">
                    <FlexItem direction="col" gap="xs">
                      <p className="text-ink font-semibold">{review.author.name}</p>
                      <StarRating value={review.rating} />
                    </FlexItem>
                    <p className="text-ink-muted text-sm">{formatTimestamp(review.createdAt)}</p>
                  </FlexItem>

                  {/* Review body */}
                  <p className="text-ink-muted leading-relaxed">{review.body}</p>
                </FlexItem>
              </div>
            ))}
        </FlexItem>
      )}

      {/*
        Empty state. It used to read "Be the first to share your experience" — a call to
        action pointing at a form directly beneath it. With the form gone that sentence
        offers something this page cannot do, so it states the fact instead and lets the
        pointer above it (which only an eligible traveller sees) do the inviting.
      */}
      {!error && data && data.items.length === 0 && (
        <StateEmpty
          title="No reviews yet"
          description="Nobody has written about this place yet. Reviews appear here once guests have stayed."
          icon={<MessageSquare className="size-8" strokeWidth={1.5} />}
          level={4}
        />
      )}
    </FlexItem>
  );
}
