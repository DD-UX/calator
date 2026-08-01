'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import type { CreateReviewInputType } from '@calator/schemas/review';
import type { ReviewableStayModel } from '@calator/schemas/reviewable-stay';
import { CreateReviewInputSchema } from '@calator/schemas/review';
import { createReview } from '@calator/sdk/reviews';
import { Button } from '@calator/ui/components/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@calator/ui/components/Dialog';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { StarRating } from '@calator/ui/components/StarRating';
import { Textarea } from '@calator/ui/components/Textarea';
import { toast } from '@calator/ui/components/Toast';
import { useDelayedFlag } from '@calator/ui/hooks/useDelayedFlag';

import { formatDateRange } from '~/features/common/helpers/date.helpers.ts';

/**
 * The ONLY place in the app a review is written.
 *
 * It lives here and not on the stay's page because a review is earned by staying: the
 * card that opens this dialog came out of `GET /api/users/me/reviewable-stays`, which
 * applies the same eligibility rule `POST` is judged by. So the trip is already proven
 * before the form exists — there is no "you cannot review this" state to design, because
 * this component is unreachable for a stay you have not finished.
 *
 * TWO SUCCESSES, NOT ONE. The endpoint answers `201 published` or `202 held`, and both
 * are the review being accepted. The held case is told plainly rather than dressed up:
 * "we have it, a moderator has not seen it yet". Pretending a held review is live would
 * make the user wonder why the stay's page does not show it; pretending it FAILED would
 * make them write it again.
 *
 * Either way the stay leaves "To review" and appears in "Written" — `onWritten` refreshes
 * exactly those two feeds. A held review has spent this author's one review of this stay,
 * so it must not still be on offer.
 */

export interface ReviewsWriteDialogProps {
  reviewable: ReviewableStayModel;

  /** Refreshes the affected feeds. Awaited, so the dialog closes over settled lists. */
  onWritten: () => Promise<void>;
}

export function ReviewsWriteDialog({ reviewable, onWritten }: ReviewsWriteDialogProps) {
  const [open, setOpen] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
    reset,
  } = useForm<CreateReviewInputType>({
    resolver: zodResolver(CreateReviewInputSchema),
    defaultValues: { rating: 0, body: '' },
  });

  const showSpinner = useDelayedFlag(isSubmitting);
  const rating = watch('rating');

  function handleOpenChange(next: boolean) {
    setOpen(next);

    // Reset on CLOSE, not on open. Resetting as it opens would wipe a half-written review
    // the instant somebody reopened the dialog they had just dismissed by mistake — and
    // this way the fields are already clean by the time it is next mounted.
    if (!next) reset();
  }

  async function onSubmit(data: CreateReviewInputType) {
    try {
      const result = await createReview(reviewable.stay.id, data);

      // Refresh BEFORE closing, so the tab underneath never shows the stay it just lost
      // for a frame. Awaiting also means a failure here is caught below rather than
      // leaving the lists stale behind a cheerfully closed dialog.
      await onWritten();

      if (result.outcome === 'published') {
        toast.success('Your review is live.', {
          description: `Thanks for telling everyone about ${reviewable.stay.name}.`,
        });
      } else {
        toast.info('Your review is with a moderator.', { description: result.message });
      }

      handleOpenChange(false);
    } catch (caught) {
      // Kept in the dialog rather than replacing it: the text they wrote is still in the
      // form, and a toast over a closed dialog would lose it.
      toast.error(
        caught instanceof Error ? caught.message : 'Could not submit your review. Try again.',
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {/*
        THE LABEL NAMES THE STAY; THE PIXELS DO NOT. "To review" is a list, and a list of
        finished trips each offering a button called "Write review" is three controls with
        one name — which is fine for an eye that reads the card above the button and
        useless to anyone pulling up a list of controls, where the page offers the same
        word three times and no way to tell them apart. The visible word stays short
        because the card already says which stay it is; the accessible name says it again
        because a control taken out of its card has to stand on its own.
      */}
      <DialogTrigger asChild>
        <Button size="sm" aria-label={`Write review for ${reviewable.stay.name}`}>
          Write review
        </Button>
      </DialogTrigger>

      {/*
        No padding on the surface. It is padding-free by contract — that is what lets the
        gallery lightbox bleed an image to its corners — so the gutter belongs to the
        header, the footer and the body block individually. `p-6` here did not centralize
        it, it stacked on the header's and the footer's own `px-6` and inset them 48px
        while this form's fields stayed on 24.
      */}
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogHeader>
            <DialogTitle>Review {reviewable.stay.name}</DialogTitle>
            <DialogDescription>
              You stayed {formatDateRange(reviewable.checkIn, reviewable.checkOut)} in{' '}
              {reviewable.stay.city}.
            </DialogDescription>
          </DialogHeader>

          {/*
            `p-6` and not the kit's usual `px-6 py-4`: those blocks hold a paragraph, and a
            paragraph can sit close under the sentence that introduced it. This one holds
            the TASK, and at 16px the description ran straight into "Your rating" so the
            context and the work read as a single block.
          */}
          <FlexItem direction="col" gap="md" className="p-6">
            <div>
              <StarRating
                label="Your rating"
                value={rating}
                onChange={(value) => setValue('rating', value, { shouldValidate: true })}
              />
              {/*
                The wording is local, not zod's. `RatingSchema` is the ENTITY's rating —
                it also parses rows coming out of the database, where "Pick a rating" would
                be nonsense in a server log — so it carries no human message, and printing
                its default here puts "Too small: expected number to be >=1" in front of
                someone who simply has not clicked a star yet. The CONDITION still comes
                from the schema; only the sentence is ours.
              */}
              {errors.rating && (
                <p role="alert" className="text-danger mt-1 text-sm">
                  Pick a rating — one to five stars.
                </p>
              )}
            </div>

            <Textarea
              label="Your review"
              rows={5}
              placeholder="What should the next guest know?"
              disabled={isSubmitting}
              {...register('body')}
              {...(errors.body?.message && { error: errors.body.message })}
            />

            <p className="text-ink-muted text-xs">
              Demo moderation: reviews that read as spam are held for a moderator.
            </p>
          </FlexItem>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} loading={showSpinner}>
              Submit review
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
