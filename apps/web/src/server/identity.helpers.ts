import { cookies } from 'next/headers';

import type { UserModel } from '@calator/schemas/user';

import { SESSION_COOKIE } from '~/features/common/constants/session.constants.ts';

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
  const userCookie = cookieStore.get(SESSION_COOKIE);

  return userCookie?.value ?? DEMO_USER_ID;
}

/**
 * Whether the visitor has been through the welcome gate.
 *
 * Distinct from `getCurrentUserId`, and the difference is the whole reason both exist:
 * that one always answers, because a request handler must always have an identity to
 * attach. This one answers "has this person entered?", which is what the gate and the
 * app shell need — and the fallback would make the answer permanently yes.
 *
 * Presence only. The user record itself is domain data and crosses the wire through the
 * SDK like everything else (AGENTS.md, "CSR by design") — a server layout reading
 * `@calator/db` for an avatar is the first step to a page that fetches in RSC.
 */
export async function hasSession(): Promise<boolean> {
  const cookieStore = await cookies();

  return cookieStore.has(SESSION_COOKIE);
}
