import { desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import type { MyGuestReviewsResponseType } from '@calator/schemas/api';
import { guestReviews, stays } from '@calator/db/schema';

import { getDbWithForeignKeys } from '~/server/db.helpers.ts';
import { getCurrentUserId } from '~/server/identity.helpers.ts';
import { withRoute } from '~/server/route.helpers.ts';
import { STAY_REF_COLUMNS } from '~/server/stay-ref.helpers.ts';

/**
 * GET /api/users/me/guest-reviews — what hosts wrote about this user, newest first.
 *
 * Reviews go both ways here: a place you stayed at has a view of you as a guest. These are
 * seeded and read-only — there is no host-facing surface in this app to write them from,
 * and inventing one would be a second product. The tab exists because a travel account
 * that only shows your opinion of everyone else is telling half a story.
 *
 * `userId` on a guest review is its SUBJECT, not its author. The host is the stay, which
 * is why the join is to `stays` and there is no author to fetch.
 */
export const GET = withRoute('GET /api/users/me/guest-reviews', async (): Promise<NextResponse> => {
  const userId = await getCurrentUserId();
  const db = await getDbWithForeignKeys();

  const rows = await db
    .select({ guestReview: guestReviews, stay: STAY_REF_COLUMNS })
    .from(guestReviews)
    .innerJoin(stays, eq(guestReviews.stayId, stays.id))
    .where(eq(guestReviews.userId, userId))
    .orderBy(desc(guestReviews.createdAt));

  return NextResponse.json({
    items: rows.map(({ guestReview, stay }) => ({ ...guestReview, stay })),
  } satisfies MyGuestReviewsResponseType);
});
