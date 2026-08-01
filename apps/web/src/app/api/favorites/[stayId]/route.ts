import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import type { FavoriteMutationResponseType } from '@calator/schemas/api';
import { favorites, stays } from '@calator/db/schema';

import { getDbWithForeignKeys } from '~/server/db.helpers.ts';
import { requireSessionUserId } from '~/server/identity.helpers.ts';
import { notFound, unauthorized } from '~/server/response.helpers.ts';
import { withRoute } from '~/server/route.helpers.ts';

interface FavoriteParamsType {
  stayId: string;
}

/**
 * PUT /api/favorites/[stayId] — add a stay to favorites.
 *
 * Idempotent: calling it twice is the same as calling it once. The userId is resolved
 * server-side from the cookie and is NOT sent in the body.
 */
export const PUT = withRoute<FavoriteParamsType>(
  'PUT /api/favorites/[stayId]',
  async (_req, context): Promise<NextResponse> => {
    const { stayId } = await context.params;
    const userId = await requireSessionUserId();

    if (userId === null) {
      return unauthorized('You must be signed in to favorite a stay.');
    }

    const db = await getDbWithForeignKeys();

    // Verify the stay exists
    const stay = await db.query.stays.findFirst({
      where: eq(stays.id, stayId),
    });

    if (stay === undefined) {
      return notFound('Stay not found.');
    }

    // Check if already favorited
    const existing = await db.query.favorites.findFirst({
      where: and(eq(favorites.userId, userId), eq(favorites.stayId, stayId)),
    });

    // If not already favorited, insert
    if (existing === undefined) {
      const createdAt = new Date().toISOString();
      await db.insert(favorites).values({
        userId,
        stayId,
        createdAt,
      });
    }

    return NextResponse.json({
      stayId,
      favorited: true,
    } satisfies FavoriteMutationResponseType);
  },
);

/**
 * DELETE /api/favorites/[stayId] — remove a stay from favorites.
 *
 * Idempotent: calling it twice is the same as calling it once. These are ADDRESSED
 * writes, not a toggle — a retry after a flaky network is always safe.
 */
export const DELETE = withRoute<FavoriteParamsType>(
  'DELETE /api/favorites/[stayId]',
  async (_req, context): Promise<NextResponse> => {
    const { stayId } = await context.params;
    const userId = await requireSessionUserId();

    if (userId === null) {
      return unauthorized('You must be signed in to unfavorite a stay.');
    }

    const db = await getDbWithForeignKeys();

    // Delete the favorite if it exists (idempotent)
    await db
      .delete(favorites)
      .where(and(eq(favorites.userId, userId), eq(favorites.stayId, stayId)));

    return NextResponse.json({
      stayId,
      favorited: false,
    } satisfies FavoriteMutationResponseType);
  },
);
