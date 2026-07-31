import { and, asc, desc, eq, gte, inArray, lte, or, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import type { StaysResponseType } from '@calator/schemas/api';
import type { DateRangeType } from '@calator/schemas/date-range';
import { blockedDates, bookings, stays } from '@calator/db/schema';
import { StaysQuerySchema } from '@calator/schemas/api';
import { STAY_SORT } from '@calator/schemas/constants';
import { isRangeAvailable } from '@calator/schemas/date-range';

import { BLOCKING_BOOKING_STATUS, toBlockedRangesByStay } from '~/server/availability.helpers.ts';
import { getDbWithForeignKeys } from '~/server/db.helpers.ts';
import { badRequest } from '~/server/response.helpers.ts';
import { withRoute } from '~/server/route.helpers.ts';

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
 *
 * AVAILABILITY IS FILTERED BEFORE COUNTING AND BEFORE PAGINATING, deliberately.
 * Filtering the page after `limit`/`offset` — as this handler used to — breaks three
 * things at once: `total` reports rows the caller can never receive, pages come back
 * shorter than `pageSize` (and vary in size), and any available stay sitting behind an
 * unavailable one is unreachable because the offsets still count the rows that were
 * dropped. Observed: `?checkIn=2026-08-05&checkOut=2026-08-07&pageSize=48` answered
 * `total: 24` with 16 items.
 *
 * The blocked set is composed the same way `POST /api/bookings` composes it — owner
 * blackouts UNION confirmed bookings. Reading only `blocked_dates` let search advertise
 * a stay that checkout then refused with a 409; search and booking now agree because
 * they are answering with the same inputs and the same rule.
 *
 * The filter runs in memory over the matching rows rather than as a SQL predicate,
 * because `isRangeAvailable` is THE availability rule (see `@calator/schemas/date-range`)
 * and restating it as SQL would create a second, silently divergent copy. The cost is
 * bounded and small — the catalogue is 24 stays, and the extra work is paid only when
 * the caller actually asks for dates.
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

  const offset = (query.page - 1) * query.pageSize;
  const requested =
    query.checkIn !== undefined && query.checkOut !== undefined
      ? ({ start: query.checkIn, end: query.checkOut } satisfies DateRangeType)
      : undefined;

  // Without dates, availability is not part of the question: count and page in SQL.
  if (requested === undefined) {
    const [countResult] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(stays)
      .where(where);

    const page = await db
      .select()
      .from(stays)
      .where(where)
      .orderBy(...orderBy)
      .limit(query.pageSize)
      .offset(offset);

    return NextResponse.json({
      items: page,
      total: countResult?.count ?? 0,
      page: query.page,
      pageSize: query.pageSize,
    } satisfies StaysResponseType);
  }

  // With dates: resolve the full ordered match set, drop the unavailable, then paginate
  // what is left — so `total` and the page boundaries describe the same collection.
  const matching = await db
    .select()
    .from(stays)
    .where(where)
    .orderBy(...orderBy);

  const available = matching.length > 0 ? await filterAvailable(db, matching, requested) : matching;

  return NextResponse.json({
    items: available.slice(offset, offset + query.pageSize),
    total: available.length,
    page: query.page,
    pageSize: query.pageSize,
  } satisfies StaysResponseType);
});

type StayRowType = typeof stays.$inferSelect;
type DbType = Awaited<ReturnType<typeof getDbWithForeignKeys>>;

/**
 * Keeps only the stays whose calendar is clear for the requested range.
 *
 * Both sources are loaded in one round trip each and grouped once, so the per-stay
 * decision is a `Map` lookup rather than a query per row.
 */
async function filterAvailable(
  db: DbType,
  rows: StayRowType[],
  requested: DateRangeType,
): Promise<StayRowType[]> {
  const stayIds = rows.map((stay) => stay.id);

  const [blackouts, bookingRows] = await Promise.all([
    db.select().from(blockedDates).where(inArray(blockedDates.stayId, stayIds)),
    db
      .select()
      .from(bookings)
      .where(and(inArray(bookings.stayId, stayIds), eq(bookings.status, BLOCKING_BOOKING_STATUS))),
  ]);

  const blockedByStay = toBlockedRangesByStay({ blackouts, bookings: bookingRows });

  return rows.filter((stay) => isRangeAvailable(requested, blockedByStay.get(stay.id) ?? []));
}
