import { z } from 'zod';

import { RATING_MAX, RATING_MIN, ReviewStatusSchema } from './constants.ts';
import { StayRefSchema, StaySchema } from './stay.ts';
import { PublicUserSchema, UserSchema } from './user.ts';

/**
 * An individual rating is a whole number of stars, enforced here AND by a DB CHECK
 * constraint. The star control cannot produce 4.3, so the data must not be able to
 * hold it — a constraint in only one of the two places is a constraint that a script
 * or a migration will eventually walk around.
 */
export const RatingSchema = z.number().int().min(RATING_MIN).max(RATING_MAX);
export type RatingType = z.infer<typeof RatingSchema>;

export const ReviewSchema = z.object({
  id: z.string(),
  stayId: StaySchema.shape.id,
  authorId: UserSchema.shape.id,
  rating: RatingSchema,
  body: z.string(),
  status: ReviewStatusSchema,
  createdAt: z.string(),
});

export type ReviewModel = z.infer<typeof ReviewSchema>;

/** What the list endpoint returns: the review with its author joined for rendering. */
export const ReviewWithAuthorSchema = ReviewSchema.extend({
  author: PublicUserSchema,
});

export type ReviewWithAuthorModel = z.infer<typeof ReviewWithAuthorSchema>;

/**
 * The same review seen from the other side: what the AUTHOR's own list needs.
 *
 * A stay's review list joins the author, because the reader knows the stay and is asking
 * who said this. "My reviews" joins the stay, because the reader is the author and is
 * asking what they said it about. Joining the author here would be shipping the user
 * their own name once per row.
 *
 * `status` rides along and is load-bearing: a held review is invisible to everyone else,
 * so its author is the one person who must be told it exists and is waiting.
 */
export const ReviewWithStaySchema = ReviewSchema.extend({
  stay: StayRefSchema,
});

export type ReviewWithStayModel = z.infer<typeof ReviewWithStaySchema>;

/**
 * The write contract. The author is NOT here — it is resolved server-side from the
 * cookie. A `authorId` field on an input schema is an invitation to post as someone
 * else.
 */
export const CreateReviewInputSchema = z.object({
  rating: RatingSchema,
  body: z
    .string()
    .trim()
    .min(20, 'Tell us a little more — at least 20 characters.')
    .max(2000, 'Reviews are capped at 2000 characters.'),
});

export type CreateReviewInputType = z.infer<typeof CreateReviewInputSchema>;
