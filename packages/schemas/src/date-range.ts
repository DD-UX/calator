import { z } from 'zod';

/**
 * Date ranges are HALF-OPEN: `[checkIn, checkOut)`.
 *
 * Check-out day is not a night. A guest leaving on the 5th and a guest arriving on
 * the 5th do not conflict — that is the single most common off-by-one in booking
 * software, and the reason every range comparison in this repo goes through the one
 * helper below instead of being re-derived at each call site.
 *
 * Dates are ISO `YYYY-MM-DD` strings, never `Date` objects. A `Date` carries a time
 * and a timezone, and a booking has neither; storing one invites a stay to shift a
 * day depending on where the server is standing.
 */

/** `YYYY-MM-DD`, and a real calendar date — `2025-02-31` is rejected. */
export const IsoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected a YYYY-MM-DD date')
  .refine((value) => {
    const time = Date.parse(`${value}T00:00:00.000Z`);
    if (Number.isNaN(time)) return false;
    // Round-trip guard: Date.parse happily normalises 2025-02-31 into March.
    return new Date(time).toISOString().slice(0, 10) === value;
  }, 'Not a real calendar date');

export type IsoDateType = z.infer<typeof IsoDateSchema>;

export const DateRangeSchema = z
  .object({
    start: IsoDateSchema,
    end: IsoDateSchema,
  })
  .refine((range) => range.start < range.end, {
    message: 'The end date must be after the start date',
    path: ['end'],
  });

export type DateRangeType = z.infer<typeof DateRangeSchema>;

const MS_PER_DAY = 86_400_000;

function toUtcMs(date: IsoDateType): number {
  return Date.parse(`${date}T00:00:00.000Z`);
}

/**
 * Do two half-open ranges share at least one night?
 *
 * Touching endpoints do NOT overlap: `[1st, 5th)` and `[5th, 9th)` are compatible.
 */
export function rangesOverlap(a: DateRangeType, b: DateRangeType): boolean {
  return a.start < b.end && b.start < a.end;
}

/** Nights booked = checkOut − checkIn. Always ≥ 1 for a valid range. */
export function nightsBetween(start: IsoDateType, end: IsoDateType): number {
  return Math.round((toUtcMs(end) - toUtcMs(start)) / MS_PER_DAY);
}

/** `addDays('2025-01-30', 3)` → `'2025-02-02'`. Month and year rollover come free. */
export function addDays(date: IsoDateType, days: number): IsoDateType {
  return new Date(toUtcMs(date) + days * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Today at UTC midnight, as an ISO date string. */
export function todayIso(): IsoDateType {
  return new Date().toISOString().slice(0, 10);
}

/**
 * A stay is available for a requested range when that range overlaps none of its
 * blocked ranges. This is THE availability rule — route handlers and the seed both
 * call it rather than restating it in SQL.
 */
export function isRangeAvailable(requested: DateRangeType, blocked: readonly DateRangeType[]) {
  return !blocked.some((range) => rangesOverlap(requested, range));
}
