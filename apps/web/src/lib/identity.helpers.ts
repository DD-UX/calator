import { cookies } from 'next/headers';

import type { UserModel } from '@calator/schemas/user';

/**
 * The demo user, Maya Santos — the fallback identity when no cookie is set.
 *
 * The cookie is `calator_user`, set by the welcome gate. This is a framed simulation,
 * not auth; the UI labels it as a demo account. Mutations attach identity server-side
 * ONLY — a `userId` in a request body is ignored or rejected.
 */
export const DEMO_USER_ID: UserModel['id'] = 'usr_maya';

/**
 * Resolves the current user's ID from the `calator_user` cookie, falling back to
 * `DEMO_USER_ID` when no cookie is set.
 *
 * Next 16: `cookies()` is async. This is the ONLY place that reads the identity cookie —
 * route handlers call this rather than reading `cookies()` themselves.
 */
export async function getCurrentUserId(): Promise<UserModel['id']> {
  const cookieStore = await cookies();
  const userCookie = cookieStore.get('calator_user');

  return userCookie?.value ?? DEMO_USER_ID;
}
