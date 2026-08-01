import { describe, expect, it } from 'vitest';

import {
  formatDate,
  formatDateLong,
  formatDateLongParts,
  formatDateRange,
  formatGuests,
  formatNights,
  formatTimestamp,
  toIsoDate,
  toLocalDate,
} from './date.helpers.ts';

describe('date.helpers', () => {
  describe('toLocalDate', () => {
    it('lands on local midnight of the day it was given', () => {
      // REGRESSION, and an expensive one. The booking calendar built its dates with
      // `new Date(iso)` — UTC midnight — while react-day-picker compares local-midnight
      // days. Three hours west of Greenwich that made the picker disable TODAY, offer
      // YESTERDAY, and highlight the cell before the one that was clicked.
      //
      // These assertions hold in every timezone, and `vitest.config.ts` pins the suite to
      // São Paulo so the broken construction cannot pass here either.
      const date = toLocalDate('2026-07-31');

      expect(date.getFullYear()).toBe(2026);
      expect(date.getMonth()).toBe(6);
      expect(date.getDate()).toBe(31);
      expect(date.getHours()).toBe(0);
    });

    it('round-trips through toIsoDate unchanged', () => {
      // The pair is the whole contract: whatever a picker hands back must store as the
      // day the visitor actually clicked.
      for (const iso of ['2026-01-01', '2026-07-31', '2026-12-31', '2024-02-29']) {
        expect(toIsoDate(toLocalDate(iso))).toBe(iso);
      }
    });
  });

  describe('formatDate', () => {
    it('names the month instead of numbering it', () => {
      expect(formatDate('2026-04-12')).toBe('12 Apr 2026');
    });

    it('renders the stored day, not the day before it', () => {
      // The regression this pins: `new Date('2026-01-01')` is UTC midnight, which is
      // 31 December in every timezone west of Greenwich. Anyone in the Americas would
      // see their check-in date shifted back a day.
      expect(formatDate('2026-01-01')).toBe('1 Jan 2026');
    });
  });

  describe('formatTimestamp', () => {
    it('shows the calendar day a record was created', () => {
      expect(formatTimestamp('2026-04-12T09:31:00.000Z')).toBe('12 Apr 2026');
    });

    it('does not shift the day for a late-evening UTC timestamp', () => {
      // The bug this pins: `new Date(iso).toLocaleDateString()` renders in the VIEWER's
      // timezone, so a review written at 23:40 UTC reads as the next day in Warsaw and
      // the previous one in Los Angeles. Narrowing to the date first makes the stored
      // day the displayed day everywhere.
      expect(formatTimestamp('2026-01-01T23:40:00.000Z')).toBe('1 Jan 2026');
    });

    it('accepts a plain date string too', () => {
      // The feeds are typed as strings, and a seeded row could carry either shape.
      expect(formatTimestamp('2026-04-12')).toBe('12 Apr 2026');
    });
  });

  describe('formatDateLong', () => {
    it('leads with the weekday', () => {
      // No comma after the weekday: that is ICU's `en-IE` pattern, not an oversight.
      // The assertion follows the locale rather than an English-US intuition about it.
      expect(formatDateLong('2026-04-12')).toBe('Sun 12 April 2026');
    });
  });

  describe('formatDateLongParts', () => {
    it('separates the weekday from the date without splitting on punctuation', () => {
      // This helper exists because the eTicket split `formatDateLong` on ', ' — a comma
      // the test above already recorded that `en-IE` does not emit. The split returned
      // `undefined` for the date, React rendered nothing, and the ticket's biggest line
      // went blank in production while every test stayed green.
      expect(formatDateLongParts('2026-04-12')).toEqual({
        weekday: 'Sun',
        date: '12 April 2026',
      });
    });

    it('leaves no separator stranded at the front of the date', () => {
      // `en-US` DOES use a comma, so this is the locale that would leak ", " into the
      // date if the literal following the weekday were not dropped with it.
      expect(formatDateLongParts('2026-04-12', 'en-US')).toEqual({
        weekday: 'Sun',
        date: 'April 12, 2026',
      });
    });

    it('recombines into the same string the one-line formatter produces', () => {
      const { weekday, date } = formatDateLongParts('2026-04-12');

      expect(`${weekday} ${date}`).toBe(formatDateLong('2026-04-12'));
    });
  });

  describe('formatDateRange', () => {
    it('drops the repeated month and year within one month', () => {
      expect(formatDateRange('2026-04-12', '2026-04-16')).toBe('12 – 16 Apr 2026');
    });

    it('keeps both months when the trip crosses one', () => {
      expect(formatDateRange('2026-04-28', '2026-05-03')).toBe('28 Apr – 3 May 2026');
    });

    it('keeps both years when the trip crosses one — the compaction may never hide that', () => {
      expect(formatDateRange('2026-12-29', '2027-01-02')).toBe('29 Dec 2026 – 2 Jan 2027');
    });
  });

  describe('formatNights / formatGuests', () => {
    it('says "night" for one and "nights" for the rest', () => {
      expect(formatNights(1)).toBe('1 night');
      expect(formatNights(4)).toBe('4 nights');
      expect(formatNights(0)).toBe('0 nights');
    });

    it('says "guest" for one and "guests" for the rest', () => {
      expect(formatGuests(1)).toBe('1 guest');
      expect(formatGuests(3)).toBe('3 guests');
    });
  });

  describe('toIsoDate', () => {
    it('reads the local calendar fields, not the UTC ones', () => {
      // A date picker hands back LOCAL midnight. `toISOString().slice(0, 10)` on this
      // exact value returns the 11th anywhere west of Greenwich — the bug this helper
      // exists to make unavailable.
      expect(toIsoDate(new Date(2026, 3, 12))).toBe('2026-04-12');
    });

    it('pads month and day, so the string is always sortable', () => {
      expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
    });

    it('round-trips with the formatters, which parse the same way', () => {
      expect(formatDate(toIsoDate(new Date(2026, 11, 31)))).toBe('31 Dec 2026');
    });
  });
});
