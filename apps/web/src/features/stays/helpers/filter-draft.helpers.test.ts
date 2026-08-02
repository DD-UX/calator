import { describe, expect, it } from 'vitest';

import { appliedSignature, EMPTY_DRAFT, fromDraft, toDraft } from './filter-draft.helpers.ts';

describe('filter-draft helpers', () => {
  describe('toDraft', () => {
    it('should turn every absent filter into an empty box', () => {
      expect(
        toDraft({
          type: undefined,
          city: undefined,
          minPrice: undefined,
          maxPrice: undefined,
          guests: undefined,
          checkIn: undefined,
          checkOut: undefined,
        }),
      ).toEqual(EMPTY_DRAFT);
    });

    it('should show applied cents as euros', () => {
      const draft = toDraft({
        type: 'apartment',
        city: 'Lisbon',
        minPrice: 5000,
        maxPrice: 15000,
        guests: 2,
        checkIn: undefined,
        checkOut: undefined,
      });

      expect(draft).toEqual({
        type: 'apartment',
        city: 'Lisbon',
        minPrice: '50',
        maxPrice: '150',
        guests: '2',
        checkIn: '',
        checkOut: '',
      });
    });

    it('should carry applied dates across untouched', () => {
      // The one pair with no unit to convert: `YYYY-MM-DD` in the URL is `YYYY-MM-DD` in
      // the draft. If a conversion ever appears here, it is a bug.
      const draft = toDraft({
        type: undefined,
        city: undefined,
        minPrice: undefined,
        maxPrice: undefined,
        guests: undefined,
        checkIn: '2026-09-01',
        checkOut: '2026-09-05',
      });

      expect(draft.checkIn).toBe('2026-09-01');
      expect(draft.checkOut).toBe('2026-09-05');
    });
  });

  describe('fromDraft', () => {
    it('should turn every empty box back into an absent filter, not a zero', () => {
      // `Number('')` is 0, and 0 is a valid nonnegative price — an empty box that became
      // `minPrice=0` would pin a pointless parameter into every shared URL.
      expect(fromDraft(EMPTY_DRAFT)).toEqual({
        type: undefined,
        city: undefined,
        minPrice: undefined,
        maxPrice: undefined,
        guests: undefined,
        checkIn: undefined,
        checkOut: undefined,
      });
    });

    it('should send the euros in the box as the cents the API reads', () => {
      expect(
        fromDraft({
          type: 'villa',
          city: 'Porto',
          minPrice: '50',
          maxPrice: '150',
          guests: '3',
          checkIn: '',
          checkOut: '',
        }),
      ).toEqual({
        type: 'villa',
        city: 'Porto',
        minPrice: 5000,
        maxPrice: 15000,
        guests: 3,
        checkIn: undefined,
        checkOut: undefined,
      });
    });

    it('should apply a complete date range', () => {
      const applied = fromDraft({ ...EMPTY_DRAFT, checkIn: '2026-09-01', checkOut: '2026-09-05' });

      expect(applied.checkIn).toBe('2026-09-01');
      expect(applied.checkOut).toBe('2026-09-05');
    });

    it('should drop a half-picked range rather than apply a parameter that does nothing', () => {
      // `/api/stays` narrows by availability only when it has both ends — probing it with
      // `checkIn` alone returns the full 24 stays. Sending half a range would put an inert
      // parameter in the URL and hand it onward to the stay card's details link.
      const onlyIn = fromDraft({ ...EMPTY_DRAFT, checkIn: '2026-09-01' });
      const onlyOut = fromDraft({ ...EMPTY_DRAFT, checkOut: '2026-09-05' });

      expect(onlyIn.checkIn).toBeUndefined();
      expect(onlyIn.checkOut).toBeUndefined();
      expect(onlyOut.checkIn).toBeUndefined();
      expect(onlyOut.checkOut).toBeUndefined();
    });

    it('should drop a same-day pair, which is zero nights rather than a short stay', () => {
      // Ranges are half-open `[checkIn, checkOut)`, and `StaysQuerySchema` refines
      // `checkIn < checkOut` — so applying this would post a request the API is
      // guaranteed to answer with a 400. react-day-picker makes it reachable: without
      // `min={1}` its first click returns `{ from: d, to: d }`.
      const sameDay = fromDraft({ ...EMPTY_DRAFT, checkIn: '2026-09-01', checkOut: '2026-09-01' });

      expect(sameDay.checkIn).toBeUndefined();
      expect(sameDay.checkOut).toBeUndefined();
    });
  });

  it('round-trips applied filters through the draft unchanged', () => {
    const applied = {
      type: 'hotel',
      city: 'Cluj',
      minPrice: 6900,
      maxPrice: 26000,
      guests: 4,
      checkIn: '2026-10-01',
      checkOut: '2026-10-08',
    } as const;

    expect(fromDraft(toDraft(applied))).toEqual(applied);
  });

  describe('appliedSignature', () => {
    it('should match for equal values held in different objects', () => {
      // The `filters` prop is rebuilt on every render, so identity is useless here — two
      // separate objects describing the same applied filters must compare as unchanged, or
      // the panel would wipe the draft mid-typing.
      const a = {
        type: undefined,
        city: 'Lisbon',
        minPrice: 5000,
        maxPrice: undefined,
        guests: 2,
        checkIn: '2026-09-01',
        checkOut: '2026-09-05',
      };
      const b = {
        type: undefined,
        city: 'Lisbon',
        minPrice: 5000,
        maxPrice: undefined,
        guests: 2,
        checkIn: '2026-09-01',
        checkOut: '2026-09-05',
      };

      expect(appliedSignature(a)).toBe(appliedSignature(b));
    });

    it('should differ when any single filter changes', () => {
      const base = {
        type: undefined,
        city: 'Lisbon',
        minPrice: 5000,
        maxPrice: undefined,
        guests: 2,
        checkIn: undefined,
        checkOut: undefined,
      };

      expect(appliedSignature({ ...base, city: 'Porto' })).not.toBe(appliedSignature(base));
      expect(appliedSignature({ ...base, minPrice: 5001 })).not.toBe(appliedSignature(base));
      expect(appliedSignature({ ...base, guests: undefined })).not.toBe(appliedSignature(base));
      expect(appliedSignature({ ...base, checkIn: '2026-09-01' })).not.toBe(appliedSignature(base));
      expect(appliedSignature({ ...base, checkOut: '2026-09-05' })).not.toBe(
        appliedSignature(base),
      );
    });

    it('should tell an absent filter apart from a zero one', () => {
      const absent = {
        type: undefined,
        city: undefined,
        minPrice: undefined,
        maxPrice: undefined,
        guests: undefined,
        checkIn: undefined,
        checkOut: undefined,
      };

      expect(appliedSignature({ ...absent, minPrice: 0 })).not.toBe(appliedSignature(absent));
    });
  });
});
