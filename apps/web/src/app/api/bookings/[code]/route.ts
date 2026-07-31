import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import type { BookingResponseType } from '@calator/schemas/api';
import { bookings, stays } from '@calator/db/schema';

import { getDbWithForeignKeys } from '~/server/db.helpers.ts';
import { getCurrentUserId } from '~/server/identity.helpers.ts';
import { notFound } from '~/server/response.helpers.ts';
import { withRoute } from '~/server/route.helpers.ts';

interface BookingParamsType {
  code: string;
}

/**
 * GET /api/bookings/[code] — fetch a booking by its confirmation code.
 *
 * The confirmation code is human-friendly (speakable over a phone) and unique. This is
 * the endpoint the confirmation page hits after checkout, and the one a "view booking"
 * link would use.
 *
 * The booking is scoped to the current user — you can only see your own bookings.
 */
export const GET = withRoute<BookingParamsType>(
  'GET /api/bookings/[code]',
  async (_req, context): Promise<NextResponse> => {
    const { code } = await context.params;
    const userId = await getCurrentUserId();
    const db = await getDbWithForeignKeys();

    // Find the booking by confirmation code
    const booking = await db.query.bookings.findFirst({
      where: eq(bookings.confirmationCode, code),
    });

    if (booking === undefined) {
      return notFound('Booking not found.');
    }

    // Verify the booking belongs to the current user
    if (booking.userId !== userId) {
      return notFound('Booking not found.');
    }

    // Fetch the stay
    const stay = await db.query.stays.findFirst({
      where: eq(stays.id, booking.stayId),
    });

    if (stay === undefined) {
      return notFound('Stay not found.');
    }

    return NextResponse.json({
      ...booking,
      stay,
    } satisfies BookingResponseType);
  },
);
