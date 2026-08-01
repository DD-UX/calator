import { eq } from 'drizzle-orm';
import { cookies } from 'next/headers';

import type { UserModel } from '@calator/schemas/user';
import { users } from '@calator/db/schema';

import { SESSION_COOKIE } from '~/features/common/constants/session.constants.ts';
import { getDbWithForeignKeys } from '~/server/db.helpers.ts';

/**
 * The demo user, Maya Santos — the fallback identity when no cookie is set.
 *
 * The cookie is `calator_user`, set by the welcome gate. This is a framed simulation,
 * not auth; the UI labels it as a demo account. Mutations attach identity server-side
 * ONLY — a `userId` in a request body is ignored or rejected.
 */
export const DEMO_USER_ID: UserModel['id'] = 'usr_maya';

/**
 * The one place the identity cookie is read and checked against the users table.
 *
 * `null` means "no valid session": either no cookie, or a cookie naming a user that does
 * not exist. Everything public in this file is a different answer to that same question,
 * which is why the lookup lives here once rather than three times.
 *
 * THE STALE COOKIE IS THE WHOLE REASON THIS VERIFIES. A cookie is a string a browser kept,
 * not a fact — it survives a reseed, a schema change, and the rename of an ID convention.
 * A cookie left over from `user-maya` used to be handed straight to an insert, where it
 * violated `userId FK → users` and surfaced as an opaque 500 on a favorite toggle.
 */
async function resolveSessionUser(): Promise<UserModel['id'] | null> {
  const cookieStore = await cookies();
  const userCookie = cookieStore.get(SESSION_COOKIE);

  if (!userCookie) return null;

  const db = await getDbWithForeignKeys();
  const user = await db.query.users.findFirst({ where: eq(users.id, userCookie.value) });

  return user?.id ?? null;
}

/**
 * The current user's ID for READ paths, falling back to the demo user.
 *
 * Read paths must always have an identity to attach — "which favorites are mine" needs an
 * answer even before anyone has been through the gate — so this one always answers. That
 * makes it the wrong helper for a mutation: see `requireSessionUserId`.
 */
export async function getCurrentUserId(): Promise<UserModel['id']> {
  return (await resolveSessionUser()) ?? DEMO_USER_ID;
}

/**
 * The session user's ID for MUTATIONS, or `null` when there is no valid session.
 *
 * Every mutation calls this and returns 401 on null. Separate from `getCurrentUserId`
 * precisely because that one's fallback would make "is anybody signed in?" permanently
 * true, which is the question a mutation is actually asking.
 */
export async function requireSessionUserId(): Promise<UserModel['id'] | null> {
  return resolveSessionUser();
}

/**
 * Whether the visitor has been through the welcome gate — the routing question.
 *
 * VERIFIED, not merely present, and that is the point. Checking only for the cookie let a
 * stale one past the gate into an app where the header greeted nobody and every mutation
 * answered 401 — a session that looked real from the outside and did not exist to the
 * server. The two answers have to come from the same place or the gate is decoration.
 *
 * Failing here instead sends the visitor back to the welcome screen, which mints a cookie
 * that names a user who exists, and the app they enter is one they can actually use.
 *
 * Presence only, still: this returns a boolean and not the user. The user record is domain
 * data and crosses the wire through the SDK like everything else (AGENTS.md, "CSR by
 * design") — a server layout reading `@calator/db` for an avatar is the first step to a
 * page that fetches in RSC.
 */
export async function hasSession(): Promise<boolean> {
  return (await resolveSessionUser()) !== null;
}
