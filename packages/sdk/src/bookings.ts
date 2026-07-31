import type { BookingResponseType, CreateBookingResponseType } from '@calator/schemas/api';
import type { ConfirmationCodeType, CreateBookingInputType } from '@calator/schemas/booking';
import { BookingResponseSchema, CreateBookingResponseSchema } from '@calator/schemas/api';
import { CreateBookingInputSchema } from '@calator/schemas/booking';

import { ApiError } from './errors.ts';
import { request } from './request.ts';

/**
 * `POST /api/bookings` — create a new booking.
 *
 * The userId is resolved server-side from the cookie and must NEVER be sent in the body.
 * All money fields (subtotal, fees, total) are recomputed server-side from the stay's
 * current price — the client's displayed total is for display only.
 *
 * A 409 Conflict means the requested dates just got taken by another user. The caller
 * branches on `error.code === 'conflict'` to show "these dates are no longer available"
 * rather than a generic error.
 */
export async function createBooking(
  input: CreateBookingInputType,
  signal?: AbortSignal,
): Promise<CreateBookingResponseType> {
  const validated = CreateBookingInputSchema.safeParse(input);
  if (!validated.success) {
    throw ApiError.fromValidationFailure(validated.error);
  }

  const requestOptions: { method: 'POST'; body: typeof validated.data; signal?: AbortSignal } = {
    method: 'POST',
    body: validated.data,
  };
  if (signal !== undefined) {
    requestOptions.signal = signal;
  }

  return request('/bookings', CreateBookingResponseSchema, requestOptions);
}

/**
 * `GET /api/bookings/[code]` — fetch a booking by its confirmation code.
 *
 * The confirmation code is human-friendly (speakable over a phone) and unique. This is
 * the endpoint the confirmation page hits after checkout, and the one a "view booking"
 * link would use.
 */
export async function getBooking(
  confirmationCode: ConfirmationCodeType,
  signal?: AbortSignal,
): Promise<BookingResponseType> {
  return request(
    `/bookings/${encodeURIComponent(confirmationCode)}`,
    BookingResponseSchema,
    signal !== undefined ? { signal } : {},
  );
}
