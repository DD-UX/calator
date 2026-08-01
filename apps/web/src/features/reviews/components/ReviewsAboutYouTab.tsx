'use client';

import { UserRoundCheck } from 'lucide-react';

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
 * "About you" — the reviews pointing the other way.
 *
 * Read-only, permanently: there is no host-facing surface in this product, so these exist
 * to make the account feel two-sided rather than to be a feature anyone operates. They are
 * seeded.
 *
 * The explainer line is not optional decoration. Without it, a tab full of five-star
 * reviews under the heading "About you" is genuinely ambiguous — a user's first reading is
 * that these are reviews they wrote, which is the tab next door. One sentence naming who
 * the author is settles it before the first card is read.
 *
 * The stay line here IS the author. `ReviewsStayLine` renders it identically to the other
 * tabs, and that is correct rather than a shortcut: in all three tabs the question that
 * line answers is "which place is this about", and here the place happens to be the one
 * doing the talking.
 */

export function ReviewsAboutYouTab() {
  const { aboutYou } = useReviews();

  if (aboutYou.isFirstLoad) return <ReviewsSkeleton />;

  // `level={3}`: the page owns `<h2>My reviews</h2>` and this sits inside one of its tabs.
  if (aboutYou.error)
    return <StateError error={aboutYou.error} onRetry={aboutYou.load} level={3} />;

  const items = aboutYou.data?.items ?? [];

  if (items.length === 0) {
    return (
      <StateEmpty
        title="No host reviews yet"
        description="Reviews hosts left about your stays will show up here after you travel."
        icon={<UserRoundCheck className="size-12" strokeWidth={1.5} aria-hidden="true" />}
        level={3}
      />
    );
  }

  return (
    <FlexItem direction="col" gap="md">
      <p className="text-ink-muted text-sm">Reviews hosts left about your stays.</p>

      {items.map((review) => (
        <Card key={review.id}>
          <CardBody>
            <FlexItem direction="col" gap="sm">
              <ReviewsStayLine stay={review.stay} />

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
