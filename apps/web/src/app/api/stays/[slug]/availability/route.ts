import { and, eq, gte, lte, or } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import type { AvailabilityResponseType } from '@calator/schemas/api';
import { blockedDates, bookings, stays } from '@calator/db/schema';
import { AvailabilityQuerySchema } from '@calator/schemas/api';
import { addDays, todayIso } from '@calator/schemas/date-range';

import { BLOCKING_BOOKING_STATUS, toBlockedRanges } from '~/server/availability.helpers.ts';
import { getDbWithForeignKeys } from '~/server/db.helpers.ts';
import { badRequest, notFound } from '~/server/response.helpers.ts';
import { withRoute } from '~/server/route.helpers.ts';

interface AvailabilityParamsType {
  slug: string;
}

/**
 * GET /api/stays/[slug]/availability — fetch blocked date ranges for a stay.
 *
 * The calendar needs the blocked ranges, not a yes/no — it has to grey out days. The
 * query is optional; when omitted, the server applies a sensible default window (90 days
 * from today).
 *
 * Sold nights are blocked nights. This endpoint used to return owner blackouts alone, so
 * a night held by a confirmed booking was drawn as selectable and only revealed itself as
 * taken at checkout, as a 409 — the worst possible moment to learn it. Both sources are
 * composed by `availability.helpers`, the same way search and the booking write do.
 */
export const GET = withRoute<AvailabilityParamsType>(
  'GET /api/stays/[slug]/availability',
  async (req, context): Promise<NextResponse> => {
    const { slug } = await context.params;
    const { searchParams } = req.nextUrl;

    // Build query object from searchParams
    const queryObject = Object.fromEntries(searchParams.entries());

    const validated = AvailabilityQuerySchema.safeParse(queryObject);
    if (!validated.success) {
      return badRequest('Invalid query parameters.', validated.error);
    }

    const query = validated.data;
    const db = await getDbWithForeignKeys();

    // Find the stay by slug or id
    const stay = await db.query.stays.findFirst({
      where: or(eq(stays.slug, slug), eq(stays.id, slug)),
    });

    if (stay === undefined) {
      return notFound('Stay not found.');
    }

    // Default window: today to 90 days out
    const from = query.from ?? todayIso();
    const to = query.to ?? addDays(from, 90);

    // Fetch both sources of unavailability, narrowed to ranges overlapping the window:
    // a range overlaps if it starts before the window ends and ends after it starts.
    const [blackouts, bookingRows] = await Promise.all([
      db
        .select()
        .from(blockedDates)
        .where(
          and(
            eq(blockedDates.stayId, stay.id),
            lte(blockedDates.startDate, to),
            gte(blockedDates.endDate, from),
          ),
        ),
      db
        .select()
        .from(bookings)
        .where(
          and(
            eq(bookings.stayId, stay.id),
            eq(bookings.status, BLOCKING_BOOKING_STATUS),
            lte(bookings.checkIn, to),
            gte(bookings.checkOut, from),
          ),
        ),
    ]);

    return NextResponse.json({
      stayId: stay.id,
      blocked: toBlockedRanges({ blackouts, bookings: bookingRows }),
    } satisfies AvailabilityResponseType);
  },
);
