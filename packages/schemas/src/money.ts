import type { IsoDateType } from './date-range.ts';
import { TAX_RATE } from './constants.ts';
import { nightsBetween } from './date-range.ts';

/**
 * Money is integer cents. Everywhere: storage, transport, arithmetic.
 *
 * Floating point cannot represent €0.10, so `0.1 + 0.2 !== 0.3` — and a booking total
 * that is a cent off is a bug report you cannot reproduce. Formatting happens once, at
 * the render edge, in `MoneyText`.
 *
 * This module is the ONLY place a total is computed. The client renders the same
 * numbers for reassurance, but `POST /api/bookings` recomputes from the database and
 * ignores whatever the client sent — see AGENTS.md, "the server is the source of truth
 * for availability and price".
 */

export interface BookingPriceInput {
  nightlyPriceCents: number;
  cleaningFeeCents: number;
  checkIn: IsoDateType;
  checkOut: IsoDateType;
}

export interface BookingPriceBreakdown {
  nights: number;
  subtotalCents: number;
  cleaningFeeCents: number;
  taxesCents: number;
  totalCents: number;
}

export function computeBookingPrice({
  nightlyPriceCents,
  cleaningFeeCents,
  checkIn,
  checkOut,
}: BookingPriceInput): BookingPriceBreakdown {
  const nights = nightsBetween(checkIn, checkOut);
  const subtotalCents = nightlyPriceCents * nights;

  // Tax the whole bill, then round once. Rounding each line separately lets the parts
  // stop adding up to the whole, which is exactly the discrepancy people notice.
  const taxesCents = Math.round((subtotalCents + cleaningFeeCents) * TAX_RATE);

  return {
    nights,
    subtotalCents,
    cleaningFeeCents,
    taxesCents,
    totalCents: subtotalCents + cleaningFeeCents + taxesCents,
  };
}

/**
 * Cents → a localized string. The one place money becomes text.
 */
export function formatMoney(cents: number, currency: string, locale = 'en-IE'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}
