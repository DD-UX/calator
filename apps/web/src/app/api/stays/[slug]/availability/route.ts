import { getDbWithForeignKeys } from '~/server/db.helpers.ts';
import { badRequest, notFound } from '~/server/response.helpers.ts';
import { withRoute } from '~/server/route.helpers.ts';
import { and, eq, gte, lte, or } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import type { AvailabilityResponseType } from '@calator/schemas/api';
import { blockedDates, stays } from '@calator/db/schema';
import { AvailabilityQuerySchema } from '@calator/schemas/api';
import { addDays, todayIso } from '@calator/schemas/date-range';

interface AvailabilityParamsType {
  slug: string;
}

/**
 * GET /api/stays/[slug]/availability — fetch blocked date ranges for a stay.
 *
 * The calendar needs the blocked ranges, not a yes/no — it has to grey out days. The
 * query is optional; when omitted, the server applies a sensible default window (90 days
 * from today).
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

    // Fetch blocked ranges that overlap the requested window
    const blocked = await db
      .select()
      .from(blockedDates)
      .where(
        and(
          eq(blockedDates.stayId, stay.id),
          // A blocked range overlaps the window if it starts before the window ends
          // and ends after the window starts.
          lte(blockedDates.startDate, to),
          gte(blockedDates.endDate, from),
        ),
      );

    return NextResponse.json({
      stayId: stay.id,
      blocked: blocked.map((range) => ({ start: range.startDate, end: range.endDate })),
    } satisfies AvailabilityResponseType);
  },
);
