import type { StaysQueryType } from '@calator/schemas/api';

/**
 * APPLIED filters: the slice of the stays query the filter panel owns. This lives in the
 * URL and is the only version of the truth that reaches `/api/stays`. Prices are in cents
 * here, because that is the unit the endpoint compares against `nightly_price_cents`.
 */
export type StaysFiltersType = Pick<
  StaysQueryType,
  'type' | 'city' | 'minPrice' | 'maxPrice' | 'guests' | 'checkIn' | 'checkOut'
>;

/**
 * DRAFT filters: what the panel's controls currently hold. Every field is a string
 * because every field is an `<input>`/`<select>` value, and a controlled input holds `''`
 * when empty rather than `undefined` — the distinction the draft→applied conversion has to
 * put back. Prices are in euros here, because the boxes are labelled `(€)`.
 *
 * The dates are the one pair that needs no conversion at all: `YYYY-MM-DD` is what the URL
 * carries, what the schema validates, and what the calendar is handed after `toLocalDate`.
 * `''` means "no date chosen", which is why they are strings here like everything else
 * rather than `IsoDateType | undefined`.
 */
export interface StaysFilterDraftType {
  type: string;
  city: string;
  minPrice: string;
  maxPrice: string;
  guests: string;
  checkIn: string;
  checkOut: string;
}
