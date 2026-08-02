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
      });

      expect(draft).toEqual({
        type: 'apartment',
        city: 'Lisbon',
        minPrice: '50',
        maxPrice: '150',
        guests: '2',
      });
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
        }),
      ).toEqual({
        type: 'villa',
        city: 'Porto',
        minPrice: 5000,
        maxPrice: 15000,
        guests: 3,
      });
    });
  });

  it('round-trips applied filters through the draft unchanged', () => {
    const applied = {
      type: 'hotel',
      city: 'Cluj',
      minPrice: 6900,
      maxPrice: 26000,
      guests: 4,
    } as const;

    expect(fromDraft(toDraft(applied))).toEqual(applied);
  });

  describe('appliedSignature', () => {
    it('should match for equal values held in different objects', () => {
      // The `filters` prop is rebuilt on every render, so identity is useless here — two
      // separate objects describing the same applied filters must compare as unchanged, or
      // the panel would wipe the draft mid-typing.
      const a = { type: undefined, city: 'Lisbon', minPrice: 5000, maxPrice: undefined, guests: 2 };
      const b = { type: undefined, city: 'Lisbon', minPrice: 5000, maxPrice: undefined, guests: 2 };

      expect(appliedSignature(a)).toBe(appliedSignature(b));
    });

    it('should differ when any single filter changes', () => {
      const base = {
        type: undefined,
        city: 'Lisbon',
        minPrice: 5000,
        maxPrice: undefined,
        guests: 2,
      };

      expect(appliedSignature({ ...base, city: 'Porto' })).not.toBe(appliedSignature(base));
      expect(appliedSignature({ ...base, minPrice: 5001 })).not.toBe(appliedSignature(base));
      expect(appliedSignature({ ...base, guests: undefined })).not.toBe(appliedSignature(base));
    });

    it('should tell an absent filter apart from a zero one', () => {
      const absent = {
        type: undefined,
        city: undefined,
        minPrice: undefined,
        maxPrice: undefined,
        guests: undefined,
      };

      expect(appliedSignature({ ...absent, minPrice: 0 })).not.toBe(appliedSignature(absent));
    });
  });
});
