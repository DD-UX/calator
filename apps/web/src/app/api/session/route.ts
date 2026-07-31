import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import type { MeResponseType } from '@calator/schemas/api';
import { users } from '@calator/db/schema';

import {
  SESSION_COOKIE,
  SESSION_COOKIE_MAX_AGE_SECONDS,
} from '~/features/common/constants/session.constants.ts';
import { getDbWithForeignKeys } from '~/server/db.helpers.ts';
import { DEMO_USER_ID } from '~/server/identity.helpers.ts';
import { notFound } from '~/server/response.helpers.ts';
import { withRoute } from '~/server/route.helpers.ts';

/**
 * The identity cookie, written server-side.
 *
 * `httpOnly` is the point of this endpoint existing at all. The welcome gate could set
 * `document.cookie` in three lines and skip the round trip — and then identity would be
 * the one thing in this app the client authors. AGENTS.md draws that line for mutations
 * ("no `userId` in request bodies, ever"), and a client-written identity cookie walks
 * around it by another door. The server decides who you are; the browser only carries it.
 *
 * No `secure` flag: it would make the gate silently fail to log anyone in over
 * `http://localhost`, which is where this runs. `sameSite: lax` keeps the session alive
 * when someone follows a shared stay link into the app.
 */
const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  path: '/',
} as const;

/**
 * POST /api/session — enter as the demo user.
 *
 * There is no password, and the response says so by returning the user it just became:
 * the welcome gate renders that name and avatar rather than assuming who it got. The body
 * is deliberately EMPTY — no user id is accepted, because an endpoint that lets the caller
 * name the identity it receives is auth with the lock left off. Which user the demo enters
 * as is a server-side constant.
 */
export const POST = withRoute('POST /api/session', async (): Promise<NextResponse> => {
  const db = await getDbWithForeignKeys();

  const user = await db.query.users.findFirst({ where: eq(users.id, DEMO_USER_ID) });

  if (user === undefined) {
    // The demo user comes from the seed. If it is missing, the database was never seeded —
    // say so plainly rather than setting a cookie pointing at a row that does not exist.
    return notFound('The demo user is missing. Run `pnpm db:setup` to seed the database.');
  }

  const response = NextResponse.json(user satisfies MeResponseType, { status: 201 });

  response.cookies.set(SESSION_COOKIE, user.id, {
    ...SESSION_COOKIE_OPTIONS,
    maxAge: SESSION_COOKIE_MAX_AGE_SECONDS,
  });

  return response;
});

/**
 * DELETE /api/session — leave.
 *
 * Idempotent, and answers 204 whether or not a cookie was there to clear: "you are not
 * signed in" is the state the caller asked for, so reporting it as a failure would only
 * give the header's logout button an error case that means nothing.
 *
 * Clearing the cookie does not lock anyone out — `getCurrentUserId()` falls back to the
 * demo user, by design. What it does is return the app to its first-run state, which is
 * what makes the welcome gate reachable again and the session lifecycle testable.
 */
export const DELETE = withRoute('DELETE /api/session', async (): Promise<NextResponse> => {
  const response = new NextResponse(null, { status: 204 });

  response.cookies.set(SESSION_COOKIE, '', { ...SESSION_COOKIE_OPTIONS, maxAge: 0 });

  return response;
});
