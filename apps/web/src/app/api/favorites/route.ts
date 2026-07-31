import { desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import type { FavoritesResponseType } from '@calator/schemas/api';
import { favorites, stays } from '@calator/db/schema';

import { getDbWithForeignKeys } from '~/server/db.helpers.ts';
import { getCurrentUserId } from '~/server/identity.helpers.ts';
import { withRoute } from '~/server/route.helpers.ts';

/**
 * GET /api/favorites — fetch the current user's favorites, with the stays joined.
 *
 * Returns an array, not paginated — favorites are a short list shown in full.
 */
export const GET = withRoute('GET /api/favorites', async (): Promise<NextResponse> => {
  const userId = await getCurrentUserId();
  const db = await getDbWithForeignKeys();

  const favoritesList = await db
    .select({
      favorite: favorites,
      stay: stays,
    })
    .from(favorites)
    .innerJoin(stays, eq(favorites.stayId, stays.id))
    .where(eq(favorites.userId, userId))
    .orderBy(desc(favorites.createdAt));

  return NextResponse.json({
    items: favoritesList.map(({ favorite, stay }) => ({
      userId: favorite.userId,
      stayId: favorite.stayId,
      createdAt: favorite.createdAt,
      stay,
    })),
  } satisfies FavoritesResponseType);
});
