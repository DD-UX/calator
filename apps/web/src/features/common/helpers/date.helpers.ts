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

/**
 * `'2026-04-12'` → that day at LOCAL midnight.
 *
 * Exported because the date picker needs it too, and the one-line alternative is a trap.
 * `new Date('2026-04-12')` is parsed as UTC midnight, so in any zone west of Greenwich it
 * IS the 11th locally — and a calendar built on it disables today, offers yesterday, and
 * highlights the cell before the one that was clicked. That is not hypothetical: it is
 * what this app did, on every machine in the Americas, until these call sites were fixed.
 *
 * Nothing about it reproduces in UTC, which is where CI stands — hence the pinned `TZ` in
 * `vitest.config.ts`.
 */
export function toLocalDate(iso: IsoDateType): Date {
  const [year, month, day] = iso.split('-').map(Number);

  return new Date(year ?? 0, (month ?? 1) - 1, day ?? 1);
}

/**
 * A `Date` back to `YYYY-MM-DD`, reading the LOCAL calendar fields.
 *
 * The inverse of `toLocalDate`, and it exists for the same reason. A date picker hands
 * back local midnight; `date.toISOString().slice(0, 10)` converts that to UTC first, so
 * everywhere west of Greenwich a traveller who clicks the 12th sends the 11th. Nothing
 * about that failure is visible in a test run in UTC, which is most of them.
 *
 * This is the ONLY sanctioned way to turn a picked `Date` into a stored date.
 */
export function toIsoDate(date: Date): IsoDateType {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

/** `2026-04-12` → `12 Apr 2026`. The unambiguous form: the month is never a number. */
export function formatDate(iso: IsoDateType, locale = 'en-IE'): string {
  return toLocalDate(iso).toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * `2026-04-12T09:31:00.000Z` → `12 Apr 2026`. The calendar day a record was created.
 *
 * Reviews and bookings store a full timestamp; every screen that shows one shows the DAY.
 * `toLocalDate` deliberately reads only `YYYY-MM-DD` — it exists to keep a date string
 * from being shifted a day by a timezone — so a timestamp has to be narrowed before it
 * gets there. Doing that narrowing at each callsite is how one of them forgets, and
 * `new Date(timestamp).toLocaleDateString()` at the others is how the app ends up
 * formatting the same kind of value two different ways on two screens.
 *
 * The time of day is dropped rather than displayed: "written at 09:31" answers a question
 * nobody asked about a review, and printing a UTC clock time next to a locally-formatted
 * date is a small lie.
 */
export function formatTimestamp(timestamp: string, locale = 'en-IE'): string {
  return formatDate(timestamp.slice(0, 10), locale);
}

/** `2026-04-12` → `Sun 12 April 2026`. For the confirmation, where the day matters. */
export function formatDateLong(iso: IsoDateType, locale = 'en-IE'): string {
  return toLocalDate(iso).toLocaleDateString(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * `2026-04-12` → `{ weekday: 'Sun', date: '12 April 2026' }`, for layouts that set the
 * weekday and the date at different sizes — the eTicket's check-in/check-out ends.
 *
 * This exists because the obvious alternative is to format the whole thing and split it,
 * and that has already gone wrong here once: `formatDateLong(…).split(', ')` assumed a
 * comma `en-IE` does not emit, so the big bold line rendered EMPTY and the date fell into
 * the caption below it. Nothing threw, because splitting on an absent separator is
 * perfectly legal — `[1]` is just `undefined`, and React renders `undefined` as nothing.
 *
 * `formatToParts` asks the formatter what each piece IS instead of guessing from
 * punctuation, so a locale that orders or separates differently still yields a weekday in
 * the weekday slot. The date side is rebuilt from every non-weekday part, with the
 * literal that trailed the weekday dropped, so no locale's separator leaks in front.
 */
export function formatDateLongParts(
  iso: IsoDateType,
  locale = 'en-IE',
): { weekday: string; date: string } {
  const parts = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).formatToParts(toLocalDate(iso));

  const weekdayIndex = parts.findIndex((part) => part.type === 'weekday');

  // No weekday in this locale's output at all: hand back the whole string as the date
  // rather than inventing an empty line — the caller's caption simply goes unused.
  if (weekdayIndex === -1) {
    return { weekday: '', date: parts.map((part) => part.value).join('') };
  }

  return {
    weekday: parts[weekdayIndex]?.value ?? '',
    date: parts
      .filter((part, index) => {
        if (index === weekdayIndex) return false;
        // The separator immediately after the weekday belongs to the weekday.
        return !(index === weekdayIndex + 1 && part.type === 'literal');
      })
      .map((part) => part.value)
      .join('')
      .trim(),
  };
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
