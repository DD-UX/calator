import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import type { CreateBookingResponseType } from '@calator/schemas/api';
import { blockedDates, bookings, stays } from '@calator/db/schema';
import { CreateBookingInputSchema } from '@calator/schemas/booking';
import { BOOKING_STATUS } from '@calator/schemas/constants';
import { isRangeAvailable } from '@calator/schemas/date-range';
import { computeBookingPrice } from '@calator/schemas/money';

import { BLOCKING_BOOKING_STATUS, toBlockedRanges } from '~/server/availability.helpers.ts';
import { generateConfirmationCode } from '~/server/booking.helpers.ts';
import { getDbWithForeignKeys } from '~/server/db.helpers.ts';
import { requireSessionUserId } from '~/server/identity.helpers.ts';
import { readJsonBody } from '~/server/request.helpers.ts';
import { badRequest, conflict, notFound, unauthorized } from '~/server/response.helpers.ts';
import { withRoute } from '~/server/route.helpers.ts';

/**
 * POST /api/bookings — create a new booking.
 *
 * The userId is resolved server-side from the cookie and must NEVER be sent in the body.
 * All money fields (subtotal, fees, total) are recomputed server-side from the stay's
 * current price — the client's displayed total is for display only.
 *
 * A 409 Conflict means the requested dates just got taken by another user or overlap an
 * existing booking or blocked range.
 *
 * Concurrency: This wraps the availability check and insert in a transaction. SQLite's
 * default isolation is SERIALIZABLE, so two simultaneous bookings for the same nights
 * cannot both succeed.
 */
export const POST = withRoute('POST /api/bookings', async (req): Promise<NextResponse> => {
  // Identity FIRST, body second. Reversing these answers "your email is malformed" to a
  // caller with no session — a validation oracle handed to someone who is not allowed to
  // create anything, and a shape of the booking schema readable without ever signing in.
  // 401 is also the truer answer: the request fails on identity whatever the body says.
  const userId = await requireSessionUserId();

  if (userId === null) {
    return unauthorized('You must be signed in to create a booking.');
  }

  const body = await readJsonBody(req);
  if (!body.ok) {
    return badRequest('Request body must be valid JSON.');
  }

  const validated = CreateBookingInputSchema.safeParse(body.value);
  if (!validated.success) {
    return badRequest('Invalid booking data.', validated.error);
  }

  const input = validated.data;

  const db = await getDbWithForeignKeys();

  // Transaction: check availability and insert atomically
  return await db.transaction(async (tx) => {
    // 1. Load the stay
    const stay = await tx.query.stays.findFirst({
      where: eq(stays.id, input.stayId),
    });

    if (stay === undefined) {
      return notFound('Stay not found.');
    }

    // 2. Re-validate availability from the DB — inside the transaction, because the
    //    client's view of the calendar is always a little stale and this is the last
    //    moment the answer can still be trusted.
    const blackouts = await tx.select().from(blockedDates).where(eq(blockedDates.stayId, stay.id));

    const bookingRows = await tx
      .select()
      .from(bookings)
      .where(and(eq(bookings.stayId, stay.id), eq(bookings.status, BLOCKING_BOOKING_STATUS)));

    const requested = { start: input.checkIn, end: input.checkOut };
    if (!isRangeAvailable(requested, toBlockedRanges({ blackouts, bookings: bookingRows }))) {
      return conflict('The requested dates are no longer available.');
    }

    // 3. Recompute the total from DB prices
    const pricing = computeBookingPrice({
      nightlyPriceCents: stay.nightlyPriceCents,
      cleaningFeeCents: stay.cleaningFeeCents,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
    });

    // 4. Insert the booking
    const bookingId = `bkg_${crypto.randomUUID()}`;
    const confirmationCode = generateConfirmationCode();
    const createdAt = new Date().toISOString();

    await tx.insert(bookings).values({
      id: bookingId,
      confirmationCode,
      userId,
      stayId: stay.id,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      guests: input.guests,
      guestName: input.guestName,
      guestEmail: input.guestEmail,
      subtotalCents: pricing.subtotalCents,
      cleaningFeeCents: pricing.cleaningFeeCents,
      taxesCents: pricing.taxesCents,
      totalCents: pricing.totalCents,
      status: BOOKING_STATUS.confirmed,
      createdAt,
    });

    // 5. Respond with the booking + stay
    return NextResponse.json(
      {
        id: bookingId,
        confirmationCode,
        userId,
        stayId: stay.id,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        guests: input.guests,
        guestName: input.guestName,
        guestEmail: input.guestEmail,
        subtotalCents: pricing.subtotalCents,
        cleaningFeeCents: pricing.cleaningFeeCents,
        taxesCents: pricing.taxesCents,
        totalCents: pricing.totalCents,
        status: BOOKING_STATUS.confirmed,
        createdAt,
        stay,
      } satisfies CreateBookingResponseType,
      { status: 201 },
    );
  });
});
