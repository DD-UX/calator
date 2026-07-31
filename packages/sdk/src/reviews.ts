import type { z } from 'zod';

import type { CreateReviewResponseType, ReviewsResponseType } from '@calator/schemas/api';
import type { CreateReviewInputType } from '@calator/schemas/review';
import type { StayModel } from '@calator/schemas/stay';
import {
  CreateReviewResponseSchema,
  ReviewsQuerySchema,
  ReviewsResponseSchema,
} from '@calator/schemas/api';
import { CreateReviewInputSchema } from '@calator/schemas/review';

import { ApiError } from './errors.ts';
import { request } from './request.ts';

type ReviewsQueryInput = z.input<typeof ReviewsQuerySchema>;

/**
 * `GET /api/stays/[id]/reviews` — paginated list of published reviews for a stay.
 */
export async function getReviews(
  stayId: StayModel['id'],
  query?: ReviewsQueryInput,
  signal?: AbortSignal,
): Promise<ReviewsResponseType> {
  const validated = ReviewsQuerySchema.safeParse(query ?? {});
  if (!validated.success) {
    throw ApiError.fromValidationFailure(validated.error);
  }

  const params = new URLSearchParams();
  // Omit defaults to keep the URL clean.
  if (validated.data.page !== undefined && validated.data.page !== 1) {
    params.set('page', String(validated.data.page));
  }
  if (validated.data.pageSize !== undefined && validated.data.pageSize !== 12) {
    params.set('pageSize', String(validated.data.pageSize));
  }

  const qs = params.toString();
  const path = qs
    ? `/stays/${encodeURIComponent(stayId)}/reviews?${qs}`
    : `/stays/${encodeURIComponent(stayId)}/reviews`;

  return request(path, ReviewsResponseSchema, signal !== undefined ? { signal } : {});
}

/**
 * `POST /api/stays/[id]/reviews` — create a new review.
 *
 * Returns a discriminated union on `outcome`: `published` carries the review, `held`
 * carries only a message. The caller branches on it — a held review must NOT be
 * renderable by accident.
 *
 * The author is resolved server-side from the cookie and must NOT be sent in the body.
 */
export async function createReview(
  stayId: StayModel['id'],
  input: CreateReviewInputType,
  signal?: AbortSignal,
): Promise<CreateReviewResponseType> {
  const validated = CreateReviewInputSchema.safeParse(input);
  if (!validated.success) {
    throw ApiError.fromValidationFailure(validated.error);
  }

  const requestOptions: { method: 'POST'; body: typeof validated.data; signal?: AbortSignal } = {
    method: 'POST',
    body: validated.data,
  };
  if (signal !== undefined) {
    requestOptions.signal = signal;
  }

  return request(
    `/stays/${encodeURIComponent(stayId)}/reviews`,
    CreateReviewResponseSchema,
    requestOptions,
  );
}
