import { z } from 'zod';

import { RatingSchema } from './review.ts';
import { StayRefSchema, StaySchema } from './stay.ts';
import { UserSchema } from './user.ts';

/**
 * A review about a guest, authored by the host (the stay). These are read-only in the
 * UI — seeded to give the "About you" tab substance, not writable through the app.
 */
export const GuestReviewSchema = z.object({
  id: z.string(),
  stayId: StaySchema.shape.id,
  userId: UserSchema.shape.id,
  rating: RatingSchema,
  body: z.string(),
  createdAt: z.string(),
});

export type GuestReviewModel = z.infer<typeof GuestReviewSchema>;

/** What the list endpoint returns: the guest review with its stay joined for rendering. */
export const GuestReviewWithStaySchema = GuestReviewSchema.extend({
  stay: StayRefSchema,
});

export type GuestReviewWithStayModel = z.infer<typeof GuestReviewWithStaySchema>;
