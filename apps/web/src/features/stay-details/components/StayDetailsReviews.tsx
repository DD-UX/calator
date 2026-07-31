'use client';

import { MessageSquare } from 'lucide-react';

import type { ReviewsResponseType } from '@calator/schemas/api';
import type { StayModel } from '@calator/schemas/stay';
import { REVIEW_STATUS } from '@calator/schemas/constants';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { StarRating } from '@calator/ui/components/StarRating';

import type { AsyncResourceType } from '~/features/common/types/async-resource.types.ts';
import { StateEmpty } from '~/features/common/components/StateEmpty.tsx';
import { StateError } from '~/features/common/components/StateError.tsx';

import { StayDetailsAddReviewForm } from './StayDetailsAddReviewForm.tsx';

/**
 * Reviews list and add-review form.
 *
 * Published reviews only — flagged reviews are NOT shown (AGENTS.md, moderation rule).
 * Each review's rating is an INTEGER 1–5, rendered with StarRating (not the aggregate).
 *
 * Empty state → shows the form as the way out. Error state → retry button.
 */

export interface StayDetailsReviewsProps {
  stayId: StayModel['id'];
  reviewsResource: AsyncResourceType<ReviewsResponseType>;
  avgRating: StayModel['avgRating'];
  reviewCount: StayModel['reviewCount'];
}

export function StayDetailsReviews({
  stayId,
  reviewsResource,
  avgRating,
  reviewCount,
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

      {/* Error state */}
      {error && <StateError error={error} onRetry={load} title="Reviews did not load" />}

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
                    <p className="text-ink-muted text-sm">
                      {new Date(review.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </FlexItem>

                  {/* Review body */}
                  <p className="text-ink-muted leading-relaxed">{review.body}</p>
                </FlexItem>
              </div>
            ))}
        </FlexItem>
      )}

      {/* Empty state */}
      {!error && data && data.items.length === 0 && (
        <StateEmpty
          title="No reviews yet"
          description="Be the first to share your experience."
          icon={<MessageSquare className="size-8" strokeWidth={1.5} />}
        />
      )}

      {/* Add review form */}
      <StayDetailsAddReviewForm stayId={stayId} onSuccess={load} />
    </FlexItem>
  );
}
