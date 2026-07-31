'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import type { CreateReviewInputType } from '@calator/schemas/review';
import type { StayModel } from '@calator/schemas/stay';
import { CreateReviewInputSchema } from '@calator/schemas/review';
import { createReview } from '@calator/sdk/reviews';
import { Button } from '@calator/ui/components/Button';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { StarRating } from '@calator/ui/components/StarRating';
import { useDelayedFlag } from '@calator/ui/hooks/useDelayedFlag';
import { cn } from '@calator/ui/lib/cn';
import { DISABLED_NATIVE } from '@calator/ui/lib/disabled';

/**
 * Add review form — star rating + text, react-hook-form + zodResolver.
 *
 * Uses CreateReviewInputSchema itself (the same schema the endpoint parses), so
 * validation is proven identical on both sides. The star control is a whole-star
 * input (1–5 int) because the schema says `int().min(1).max(5)`.
 *
 * Submission can return "published" or "held" (discriminated union on `outcome`).
 * A held review (HTTP 202) is a SUCCESS with a different message, not an error:
 * say so plainly, do not pretend the review is live.
 *
 * Disabled-with-spinner during submit (via useDelayedFlag, AGENTS.md).
 */

export interface StayDetailsAddReviewFormProps {
  stayId: StayModel['id'];
  onSuccess: () => void;
}

export function StayDetailsAddReviewForm({ stayId, onSuccess }: StayDetailsAddReviewFormProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
    reset,
  } = useForm<CreateReviewInputType>({
    resolver: zodResolver(CreateReviewInputSchema),
    defaultValues: {
      rating: 0,
      body: '',
    },
  });

  const showSpinner = useDelayedFlag(isSubmitting);
  const rating = watch('rating');

  async function onSubmit(data: CreateReviewInputType) {
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      const result = await createReview(stayId, data);

      if (result.outcome === 'published') {
        setSubmitSuccess('Your review has been published. Thank you!');
        reset();
        onSuccess();
      } else {
        // held for moderation (202)
        setSubmitSuccess(result.message);
        reset();
      }
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Failed to submit review. Please try again.',
      );
    }
  }

  const disabled = isSubmitting;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="border-border-subtle rounded-xl border p-6">
      <FlexItem direction="col" gap="md">
        <h4 className="text-ink text-lg font-semibold">Share your experience</h4>

        {/* Star rating */}
        <div>
          <StarRating
            label="Your rating"
            value={rating}
            onChange={(value) => setValue('rating', value, { shouldValidate: true })}
          />
          {errors.rating && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {errors.rating.message}
            </p>
          )}
        </div>

        {/* Review body (inline textarea following Input pattern) */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="review-body" className="text-ink text-sm font-medium">
            Your review
          </label>
          <textarea
            id="review-body"
            {...register('body')}
            disabled={disabled}
            rows={4}
            placeholder="Tell us about your stay..."
            aria-invalid={errors.body ? 'true' : undefined}
            className={cn(
              'border-border bg-surface text-ink rounded-md border px-3 py-2 text-base',
              'placeholder:text-ink-muted',
              'focus-visible:ring-ring focus-visible:ring-offset-surface focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
              errors.body && 'border-danger focus-visible:ring-danger',
              DISABLED_NATIVE,
            )}
          />
          {errors.body && (
            <p role="alert" className="text-danger text-sm">
              {errors.body.message}
            </p>
          )}
        </div>

        {/* Submit button */}
        <Button type="submit" disabled={disabled} loading={showSpinner}>
          Submit review
        </Button>

        {/* Success message */}
        {submitSuccess && (
          <p role="status" className="text-accent text-sm">
            {submitSuccess}
          </p>
        )}

        {/* Error message */}
        {submitError && (
          <p role="alert" className="text-danger text-sm">
            {submitError}
          </p>
        )}

        {/* Mock disclaimer */}
        <p className="text-ink-muted text-xs">
          Demo moderation: reviews with spam keywords are auto-flagged.
        </p>
      </FlexItem>
    </form>
  );
}
