'use client';

import type { BookingWithStayModel } from '@calator/schemas/booking';

import { ConfirmationTicket } from './ConfirmationTicket.tsx';

/**
 * The booking confirmation screen — now an eTicket, a keepable printable travel document.
 *
 * All money figures are the server's charged amounts (booking.subtotalCents, etc.), rendered
 * verbatim. Do NOT recompute them client-side — `computeBookingPrice` is for estimating
 * BEFORE a booking exists; once the server has spoken, its numbers are the receipt, and a
 * second calculation is a chance to disagree with it.
 */

export interface ConfirmationDetailsProps {
  booking: BookingWithStayModel;
}

export function ConfirmationDetails({ booking }: ConfirmationDetailsProps) {
  return <ConfirmationTicket booking={booking} guestName={booking.guestName} />;
}
