'use client';

import { MessageSquareText } from 'lucide-react';

import { REVIEW_STATUS } from '@calator/schemas/constants';
import { Badge } from '@calator/ui/components/Badge';
import { Card, CardBody } from '@calator/ui/components/Card';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { StarRating } from '@calator/ui/components/StarRating';

import { StateEmpty } from '~/features/common/components/StateEmpty.tsx';
import { StateError } from '~/features/common/components/StateError.tsx';
import { formatTimestamp } from '~/features/common/helpers/date.helpers.ts';

import { useReviews } from '../context/Reviews.context.tsx';
import { ReviewsSkeleton } from './ReviewsSkeleton.tsx';
import { ReviewsStayLine } from './ReviewsStayLine.tsx';

/**
 * "Written" — what this user said, including what nobody else can see.
 *
 * A flagged review is invisible on the stay's public list, which makes its author the one
 * person in the world who must be told it exists. Rendering the held chip is not a nicety:
 * without it, someone who wrote a review, was moderated, and then looked at the stay's
 * page would conclude the app lost their writing and write it again — which the endpoint
 * would refuse, with a message about having already reviewed the place. The chip is what
 * keeps that loop from starting.
 *
 * The date is the date it was WRITTEN, not the date of the trip. This tab is a record of
 * what the author said and when — the trip that earned it is the previous tab's business.
 */

export function ReviewsWrittenTab() {
  const { written } = useReviews();

  if (written.isFirstLoad) return <ReviewsSkeleton />;

  // `level={3}`: the page owns `<h2>My reviews</h2>` and this sits inside one of its tabs.
  if (written.error) return <StateError error={written.error} onRetry={written.load} level={3} />;

  const items = written.data?.items ?? [];

  if (items.length === 0) {
    return (
      <StateEmpty
        title="You have not written a review yet"
        description="Reviews you write appear here, held ones included."
        icon={<MessageSquareText className="size-12" strokeWidth={1.5} aria-hidden="true" />}
        level={3}
      />
    );
  }

  return (
    <FlexItem direction="col" gap="md">
      {items.map((review) => (
        <Card key={review.id}>
          <CardBody>
            <FlexItem direction="col" gap="sm">
              <FlexItem align="start" justify="between" gap="md" className="flex-wrap">
                <ReviewsStayLine stay={review.stay} />
                {review.status === REVIEW_STATUS.flagged && (
                  <Badge variant="warning">Held for review</Badge>
                )}
              </FlexItem>

              <FlexItem align="center" gap="sm" className="flex-wrap">
                <StarRating value={review.rating} />
                <span className="text-ink-muted text-xs tracking-wide uppercase">
                  {formatTimestamp(review.createdAt)}
                </span>
              </FlexItem>

              <p className="text-ink text-sm leading-relaxed">{review.body}</p>
            </FlexItem>
          </CardBody>
        </Card>
      ))}
    </FlexItem>
  );
}
