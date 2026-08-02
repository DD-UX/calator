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
 * The two directions of the render edge, for controls that TAKE money as well as show it.
 *
 * `formatMoney` below is the read edge and was, for a long time, the only edge that
 * existed — which is precisely how the price filter shipped broken. The panel is labelled
 * "Price per night (€)", so a traveller types `100` meaning a hundred euros; the value
 * went to `/api/stays` untouched and was compared against `nightly_price_cents`, i.e. one
 * euro. Every stay in the seed costs between €69 and €260, so a max of "100" matched
 * nothing and a min of "100" matched everything — a filter that looked broken in one
 * direction and inert in the other, from a single missing multiplication.
 *
 * Naming them as a pair, next to the formatter, is the point: an input that accepts money
 * has a boundary to cross too, and it now has somewhere to cross it.
 *
 * `Math.round` rather than `Math.trunc` because the input accepts decimals: `19.99` is
 * 1999 cents, and floating point renders that product as 1998.9999999999998.
 */
export function eurosToCents(euros: number): number {
  return Math.round(euros * 100);
}

export function centsToEuros(cents: number): number {
  return cents / 100;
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
