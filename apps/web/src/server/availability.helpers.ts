import type { blockedDates, bookings } from '@calator/db/schema';
import type { DateRangeType } from '@calator/schemas/date-range';
import { BOOKING_STATUS } from '@calator/schemas/constants';

/**
 * What holds a calendar, in one place.
 *
 * A stay's nights are taken by TWO independent things: the owner's blackout ranges in
 * `blocked_dates`, and the nights already sold by a confirmed booking. Any endpoint that
 * answers an availability question must consider both — search, the calendar, and the
 * booking write alike. When they didn't, search happily advertised a stay whose dates
 * checkout then refused with a 409, and the calendar drew a bookable day over a sold one.
 *
 * The composition rule lives here so those three answers cannot drift apart again. The
 * OVERLAP rule itself is not restated here — that is `isRangeAvailable` in
 * `@calator/schemas/date-range`, and it stays the single definition.
 *
 * A cancelled booking releases its nights, which is why the status filter is explicit
 * rather than "any booking row". If cancellation ever grows a grace period, this constant
 * is the one thing that changes.
 */
export const BLOCKING_BOOKING_STATUS = BOOKING_STATUS.confirmed;

/**
 * Only the columns that describe a held range — deliberately narrower than the rows the
 * callers select. A helper that demanded whole rows would force every caller to fetch
 * every column, and would make the fixtures in its own tests bigger than the behaviour
 * they cover.
 */
type BlackoutRowType = Pick<typeof blockedDates.$inferSelect, 'stayId' | 'startDate' | 'endDate'>;
type BookingRowType = Pick<typeof bookings.$inferSelect, 'stayId' | 'checkIn' | 'checkOut'>;

export interface BlockedSourcesType {
  blackouts: readonly BlackoutRowType[];
  bookings: readonly BookingRowType[];
}

/**
 * Folds both sources into the flat range list `isRangeAvailable` expects.
 *
 * Ranges are NOT merged or de-duplicated: overlap is a boolean question, so a day covered
 * twice is no more unavailable than a day covered once, and merging would only cost time
 * and invent a second representation to keep correct.
 */
export function toBlockedRanges({ blackouts, bookings: bookingRows }: BlockedSourcesType) {
  const ranges: DateRangeType[] = [];
  for (const row of blackouts) ranges.push({ start: row.startDate, end: row.endDate });
  for (const row of bookingRows) ranges.push({ start: row.checkIn, end: row.checkOut });
  return ranges;
}

/**
 * The same fold, grouped by stay — for the endpoints that answer about many stays at once.
 *
 * A stay with no entry is unconstrained: absence of a row means nothing blocks it, so
 * callers should read a miss as "available", never as "unknown".
 */
export function toBlockedRangesByStay({ blackouts, bookings: bookingRows }: BlockedSourcesType) {
  const byStay = new Map<string, DateRangeType[]>();

  const push = (stayId: string, range: DateRangeType) => {
    const existing = byStay.get(stayId);
    if (existing === undefined) byStay.set(stayId, [range]);
    else existing.push(range);
  };

  for (const row of blackouts) push(row.stayId, { start: row.startDate, end: row.endDate });
  for (const row of bookingRows) push(row.stayId, { start: row.checkIn, end: row.checkOut });

  return byStay;
}
