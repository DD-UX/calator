import { desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import type { MyReviewsResponseType } from '@calator/schemas/api';
import { reviews, stays } from '@calator/db/schema';

import { getDbWithForeignKeys } from '~/server/db.helpers.ts';
import { getCurrentUserId } from '~/server/identity.helpers.ts';
import { withRoute } from '~/server/route.helpers.ts';
import { STAY_REF_COLUMNS } from '~/server/stay-ref.helpers.ts';

/**
 * GET /api/users/me/reviews — the reviews this user wrote, newest first.
 *
 * `me` in the path, never a `userId` parameter: the identity comes from the cookie, and a
 * parameter is a thing a caller supplies. Whoever tried `?userId=` on a route that had one
 * would be reading someone else's records.
 *
 * EVERY STATUS, INCLUDING FLAGGED — the one list in the app that does. A held review is
 * hidden from the stay's public list, which leaves exactly one person who can be told it
 * exists and is waiting: the author. Filtering to `published` here would let someone write
 * a review, watch it vanish, and write it again.
 *
 * Unpaginated: one person's own reviews over one demo lifetime is tens of rows.
 */
export const GET = withRoute('GET /api/users/me/reviews', async (): Promise<NextResponse> => {
  const userId = await getCurrentUserId();
  const db = await getDbWithForeignKeys();

  const rows = await db
    .select({ review: reviews, stay: STAY_REF_COLUMNS })
    .from(reviews)
    .innerJoin(stays, eq(reviews.stayId, stays.id))
    .where(eq(reviews.authorId, userId))
    .orderBy(desc(reviews.createdAt));

  return NextResponse.json({
    items: rows.map(({ review, stay }) => ({ ...review, stay })),
  } satisfies MyReviewsResponseType);
});
