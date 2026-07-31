import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import type { MeResponseType } from '@calator/schemas/api';
import { users } from '@calator/db/schema';

import { getDbWithForeignKeys } from '~/server/db.helpers.ts';
import { getCurrentUserId } from '~/server/identity.helpers.ts';
import { notFound } from '~/server/response.helpers.ts';
import { withRoute } from '~/server/route.helpers.ts';

/**
 * GET /api/me — fetch the current user's profile.
 *
 * The userId is resolved server-side from the cookie (falling back to DEMO_USER_ID when
 * no cookie is set). This endpoint never fails with 401 — it always returns a user.
 */
export const GET = withRoute('GET /api/me', async (): Promise<NextResponse> => {
  const userId = await getCurrentUserId();
  const db = await getDbWithForeignKeys();

  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  if (user === undefined) {
    return notFound('User not found.');
  }

  return NextResponse.json(user satisfies MeResponseType);
});
