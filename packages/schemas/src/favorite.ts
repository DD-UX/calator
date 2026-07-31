import { z } from 'zod';

import { StaySchema } from './stay.ts';
import { UserSchema } from './user.ts';

/**
 * Composite key `(userId, stayId)` — favouriting is a set membership, not an event,
 * so the same pair can only exist once and the database says so.
 *
 * The API is deliberately ADDRESSED, not a toggle: `PUT /api/favorites/[stayId]` and
 * `DELETE /api/favorites/[stayId]`. A `POST /toggle` turns a retry after a flaky
 * network into the opposite of what the user asked for; `PUT` twice is `PUT` once.
 */
export const FavoriteSchema = z.object({
  userId: UserSchema.shape.id,
  stayId: StaySchema.shape.id,
  createdAt: z.string(),
});

export type FavoriteModel = z.infer<typeof FavoriteSchema>;

/** `GET /api/favorites` returns the stays themselves — the list page renders cards. */
export const FavoriteWithStaySchema = FavoriteSchema.extend({
  stay: StaySchema,
});

export type FavoriteWithStayModel = z.infer<typeof FavoriteWithStaySchema>;
