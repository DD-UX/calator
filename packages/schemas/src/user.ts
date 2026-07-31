import { z } from 'zod';

/**
 * No auth, no roles, no passwords — by design, and documented as a tradeoff in the
 * README. A four-hour demo does not learn anything from RBAC.
 *
 * Identity is a `calator_user` cookie that route handlers resolve server-side, falling
 * back to `DEMO_USER_ID`. Mutations NEVER accept a user id from a request body: that is
 * the difference between "no auth" and "anyone can act as anyone".
 */
export const UserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.email(),
  avatarUrl: z.url(),
  createdAt: z.string(),
});

export type UserModel = z.infer<typeof UserSchema>;

/** The subset safe to render next to someone else's content. */
export const PublicUserSchema = UserSchema.pick({ id: true, name: true, avatarUrl: true });

export type PublicUserModel = z.infer<typeof PublicUserSchema>;
