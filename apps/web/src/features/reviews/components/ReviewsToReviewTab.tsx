'use client';

import { PenLine } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@calator/ui/components/Button';
import { Card, CardBody } from '@calator/ui/components/Card';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { cn } from '@calator/ui/lib/cn';

import { StateEmpty } from '~/features/common/components/StateEmpty.tsx';
import { StateError } from '~/features/common/components/StateError.tsx';
import { ROUTES } from '~/features/common/constants/routes.constants.ts';
import { formatDateRange } from '~/features/common/helpers/date.helpers.ts';

import { useReviews } from '../context/Reviews.context.tsx';
import { ReviewsSkeleton } from './ReviewsSkeleton.tsx';
import { REVIEWS_STAY_LINE_TEXT_OFFSET, ReviewsStayLine } from './ReviewsStayLine.tsx';
import { ReviewsWriteDialog } from './ReviewsWriteDialog.tsx';

/**
 * "To review" — the only tab with something to do in it.
 *
 * Every card here came out of `GET /api/users/me/reviewable-stays`, which runs the same
 * eligibility rule `POST /api/stays/[slug]/reviews` is judged by. That is the guarantee
 * this tab rests on: a card it offers is a review the server will accept. There is no
 * "you cannot review this yet" state to render, because such a stay never reaches this
 * list.
 *
 * The dates are on the card and not merely in the dialog, because a returning traveller
 * with two finished trips needs to know which one they are being asked about before they
 * click.
 */

export function ReviewsToReviewTab() {
  const { toReview, onReviewWritten } = useReviews();

  if (toReview.isFirstLoad) return <ReviewsSkeleton />;

  // `level={3}`: the page owns `<h2>My reviews</h2>` and this sits inside one of its tabs.
  if (toReview.error)
    return <StateError error={toReview.error} onRetry={toReview.load} level={3} />;

  const items = toReview.data?.items ?? [];

  if (items.length === 0) {
    return (
      <StateEmpty
        title="No stays waiting on a review"
        description="Reviews are earned by staying. Once a trip is over, the place shows up here."
        icon={<PenLine className="size-12" strokeWidth={1.5} aria-hidden="true" />}
        action={
          <Button asChild variant="secondary">
            <Link href={ROUTES.stays}>Book your next trip</Link>
          </Button>
        }
        level={3}
      />
    );
  }

  return (
    <FlexItem direction="col" gap="md">
      {items.map((item) => (
        <Card key={item.bookingId}>
          <CardBody>
            {/*
              Stacked until `sm`, side-by-side above it. Kept as one wrapping row, the
              button holds its width and the stay's name is what gives way — "Graça
              Rooftop Studio" truncates to "Graça Rooft…" on a phone, which is the one
              piece of text on the card the reader needs to identify the trip.
            */}
            <FlexItem
              direction="col"
              align="start"
              gap="md"
              className="sm:flex-row sm:items-center sm:justify-between"
            >
              <FlexItem direction="col" gap="xs" className="min-w-0 sm:flex-1">
                <ReviewsStayLine stay={item.stay} />
                {/*
                  Offset to sit under the stay's NAME, not under its thumbnail — the date
                  belongs to the booking above it, and a line starting further left than
                  the thing it describes reads as an orphan.
                */}
                <p className={cn(REVIEWS_STAY_LINE_TEXT_OFFSET, 'text-ink-muted text-sm')}>
                  You stayed {formatDateRange(item.checkIn, item.checkOut)}
                </p>
              </FlexItem>
              <ReviewsWriteDialog reviewable={item} onWritten={onReviewWritten} />
            </FlexItem>
          </CardBody>
        </Card>
      ))}
    </FlexItem>
  );
}
