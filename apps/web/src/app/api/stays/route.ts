import { getDbWithForeignKeys } from '~/server/db.helpers.ts';
import { badRequest } from '~/server/response.helpers.ts';
import { withRoute } from '~/server/route.helpers.ts';
import { and, asc, desc, eq, gte, lte, or, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import type { StaysResponseType } from '@calator/schemas/api';
import { blockedDates, stays } from '@calator/db/schema';
import { StaysQuerySchema } from '@calator/schemas/api';
import { STAY_SORT } from '@calator/schemas/constants';
import { isRangeAvailable } from '@calator/schemas/date-range';

/**
 * GET /api/stays — paginated search with optional filters.
 *
 * Supports:
 * - Text search (q) — name or description
 * - Type filter
 * - City filter
 * - Price range (minPrice, maxPrice) — in cents
 * - Guest capacity (guests)
 * - Date range (checkIn, checkOut) — availability check
 * - Sort (relevance, price_asc, price_desc, rating)
 * - Pagination (page, pageSize)
 */
export const GET = withRoute('GET /api/stays', async (req): Promise<NextResponse> => {
  const { searchParams } = req.nextUrl;

  // Build an object from searchParams — every field arrives as a string.
  const queryObject = Object.fromEntries(searchParams.entries());

  const validated = StaysQuerySchema.safeParse(queryObject);
  if (!validated.success) {
    return badRequest('Invalid query parameters.', validated.error);
  }

  const query = validated.data;
  const db = await getDbWithForeignKeys();

  // Build WHERE conditions
  const conditions = [];

  if (query.q !== undefined) {
    const search = `%${query.q.toLowerCase()}%`;
    conditions.push(
      or(sql`LOWER(${stays.name}) LIKE ${search}`, sql`LOWER(${stays.description}) LIKE ${search}`),
    );
  }

  if (query.type !== undefined) {
    conditions.push(eq(stays.type, query.type));
  }

  if (query.city !== undefined) {
    conditions.push(eq(stays.city, query.city));
  }

  if (query.minPrice !== undefined) {
    conditions.push(gte(stays.nightlyPriceCents, query.minPrice));
  }

  if (query.maxPrice !== undefined) {
    conditions.push(lte(stays.nightlyPriceCents, query.maxPrice));
  }

  if (query.guests !== undefined) {
    conditions.push(gte(stays.maxGuests, query.guests));
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  // Build ORDER BY
  let orderBy;
  switch (query.sort) {
    case STAY_SORT.price_asc:
      orderBy = [asc(stays.nightlyPriceCents)];
      break;
    case STAY_SORT.price_desc:
      orderBy = [desc(stays.nightlyPriceCents)];
      break;
    case STAY_SORT.rating:
      orderBy = [desc(stays.avgRating), desc(stays.reviewCount)];
      break;
    case STAY_SORT.relevance:
    default:
      // Relevance: if there's a search query, prioritize review count; otherwise by ID.
      orderBy = query.q !== undefined ? [desc(stays.reviewCount)] : [asc(stays.id)];
      break;
  }

  // Count total matching stays
  const [countResult] = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(stays)
    .where(where);

  const total = countResult?.count ?? 0;

  // Fetch the page of stays
  const offset = (query.page - 1) * query.pageSize;
  let stayList = await db
    .select()
    .from(stays)
    .where(where)
    .orderBy(...orderBy)
    .limit(query.pageSize)
    .offset(offset);

  // If date range is specified, filter by availability
  if (query.checkIn !== undefined && query.checkOut !== undefined) {
    const stayIds = stayList.map((stay) => stay.id);
    if (stayIds.length > 0) {
      const blocked = await db
        .select()
        .from(blockedDates)
        .where(sql`${blockedDates.stayId} IN ${stayIds}`);

      const blockedByStay = new Map<string, typeof blocked>();
      for (const range of blocked) {
        const existing = blockedByStay.get(range.stayId) ?? [];
        existing.push(range);
        blockedByStay.set(range.stayId, existing);
      }

      stayList = stayList.filter((stay: (typeof stayList)[number]) => {
        const stayBlocked = blockedByStay.get(stay.id) ?? [];
        // checkIn and checkOut are guaranteed to be defined because we're inside the if block
        if (query.checkIn === undefined || query.checkOut === undefined) return true;

        return isRangeAvailable(
          { start: query.checkIn, end: query.checkOut },
          stayBlocked.map((b: (typeof stayBlocked)[number]) => ({
            start: b.startDate,
            end: b.endDate,
          })),
        );
      });
    }
  }

  return NextResponse.json({
    items: stayList,
    total,
    page: query.page,
    pageSize: query.pageSize,
  } satisfies StaysResponseType);
});
