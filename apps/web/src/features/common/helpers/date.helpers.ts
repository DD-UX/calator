import type { IsoDateType } from '@calator/schemas/date-range';

/**
 * ISO dates → the strings a traveller reads.
 *
 * Storage is `YYYY-MM-DD` and stays that way (see `packages/schemas/date-range`); this
 * module is the render edge, the date equivalent of `formatMoney`. It lives here rather
 * than in `packages/schemas` because a display string is not domain truth — the server
 * never parses one back.
 *
 * Every function builds the `Date` from the parts rather than `new Date('2026-04-12')`.
 * That form is parsed as UTC midnight, so west of Greenwich `toLocaleDateString` renders
 * the day BEFORE — a check-in date that is off by one for half the planet.
 */

function toLocalDate(iso: IsoDateType): Date {
  const [year, month, day] = iso.split('-').map(Number);

  return new Date(year ?? 0, (month ?? 1) - 1, day ?? 1);
}

/** `2026-04-12` → `12 Apr 2026`. The unambiguous form: the month is never a number. */
export function formatDate(iso: IsoDateType, locale = 'en-IE'): string {
  return toLocalDate(iso).toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** `2026-04-12` → `Sun, 12 April 2026`. For the confirmation, where the day matters. */
export function formatDateLong(iso: IsoDateType, locale = 'en-IE'): string {
  return toLocalDate(iso).toLocaleDateString(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * A stay, in one line.
 *
 * The shared year is dropped from the left side (`12 – 16 Apr 2026`, not
 * `12 Apr 2026 – 16 Apr 2026`) because repeating it is noise, and the shared month too.
 * A range that crosses either boundary prints both sides in full, so the compaction can
 * never hide the fact that a trip spans a month or a new year.
 */
export function formatDateRange(checkIn: IsoDateType, checkOut: IsoDateType, locale = 'en-IE') {
  const start = toLocalDate(checkIn);
  const end = toLocalDate(checkOut);

  if (start.getFullYear() !== end.getFullYear()) {
    return `${formatDate(checkIn, locale)} – ${formatDate(checkOut, locale)}`;
  }

  if (start.getMonth() !== end.getMonth()) {
    const left = start.toLocaleDateString(locale, { day: 'numeric', month: 'short' });

    return `${left} – ${formatDate(checkOut, locale)}`;
  }

  return `${start.getDate()} – ${formatDate(checkOut, locale)}`;
}

/**
 * `2` → `2 nights`. Pluralization by hand, deliberately: `Intl.PluralRules` for one
 * English word in one locale is a dependency on a whole category system to answer a
 * question with two answers.
 */
export function formatNights(nights: number): string {
  return `${nights} ${nights === 1 ? 'night' : 'nights'}`;
}

/** `3` → `3 guests`. Same reasoning as `formatNights`. */
export function formatGuests(guests: number): string {
  return `${guests} ${guests === 1 ? 'guest' : 'guests'}`;
}
