import { describe, expect, it } from 'vitest';

import {
  mergeTripParams,
  parseStaysQuery,
  readTripParams,
  staysQueryToSearchParams,
  toTripParams,
  withTripParams,
} from './search-params.helpers.ts';

describe('search-params.helpers', () => {
  describe('parseStaysQuery', () => {
    it('applies the schema defaults to an empty URL', () => {
      const query = parseStaysQuery(new URLSearchParams());

      expect(query).toMatchObject({ sort: 'relevance', page: 1, pageSize: 12 });
    });

    it('coerces the numeric parameters the URL can only carry as strings', () => {
      const query = parseStaysQuery(new URLSearchParams('page=3&guests=4&maxPrice=20000'));

      expect(query).toMatchObject({ page: 3, guests: 4, maxPrice: 20000 });
    });

    it('drops a malformed parameter and keeps the rest of the search', () => {
      // A URL is user-editable and arrives from bookmarks and typos. Losing the city
      // someone typed because they also fat-fingered the guest count is the failure mode
      // this rule exists to prevent.
      const query = parseStaysQuery(new URLSearchParams('city=Lisbon&guests=-4'));

      expect(query.city).toBe('Lisbon');
      expect(query.guests).toBeUndefined();
    });

    it('drops a cross-field violation without discarding the fields that were fine', () => {
      const query = parseStaysQuery(
        new URLSearchParams('q=loft&checkIn=2026-04-16&checkOut=2026-04-12'),
      );

      expect(query.q).toBe('loft');
      expect(query.checkOut).toBeUndefined();
    });

    it('never throws, whatever the URL says', () => {
      expect(() =>
        parseStaysQuery(new URLSearchParams('page=abc&pageSize=999&type=castle')),
      ).not.toThrow();
    });
  });

  describe('staysQueryToSearchParams', () => {
    it('omits empty values rather than serializing them as bare keys', () => {
      const params = staysQueryToSearchParams({ q: '', city: 'Porto', guests: undefined });

      expect(params.toString()).toBe('city=Porto');
    });

    it('emits keys in a stable order, so one search is always one URL', () => {
      const a = staysQueryToSearchParams({ sort: 'price_asc', city: 'Porto', page: 2 });
      const b = staysQueryToSearchParams({ page: 2, sort: 'price_asc', city: 'Porto' });

      expect(a.toString()).toBe(b.toString());
    });

    it('round-trips through the parser', () => {
      const params = staysQueryToSearchParams({ city: 'Porto', guests: 3, sort: 'rating' });

      expect(parseStaysQuery(params)).toMatchObject({
        city: 'Porto',
        guests: 3,
        sort: 'rating',
      });
    });
  });

  describe('readTripParams / withTripParams', () => {
    it('lifts only the three parameters that travel', () => {
      const trip = readTripParams(
        new URLSearchParams(
          'city=Porto&checkIn=2026-04-12&checkOut=2026-04-16&guests=2&sort=price_asc',
        ),
      );

      expect(trip).toEqual({ checkIn: '2026-04-12', checkOut: '2026-04-16', guests: '2' });
    });

    it('leaves the href untouched when there is no trip to carry', () => {
      expect(withTripParams('/stays/alfama-tile-house', {})).toBe('/stays/alfama-tile-house');
    });

    it('carries the dates from a search into a details link', () => {
      const trip = readTripParams(
        new URLSearchParams('checkIn=2026-04-12&checkOut=2026-04-16&guests=2'),
      );

      expect(withTripParams('/stays/alfama-tile-house', trip)).toBe(
        '/stays/alfama-tile-house?checkIn=2026-04-12&checkOut=2026-04-16&guests=2',
      );
    });

    it('survives the two hops from search to details to checkout unchanged', () => {
      const fromSearch = readTripParams(
        new URLSearchParams('checkIn=2026-04-12&checkOut=2026-04-16&guests=2'),
      );
      const detailsUrl = withTripParams('/stays/alfama-tile-house', fromSearch);
      const fromDetails = readTripParams(new URLSearchParams(detailsUrl.split('?')[1] ?? ''));

      expect(fromDetails).toEqual(fromSearch);
    });
  });

  describe('toTripParams', () => {
    it('omits a date that has not been picked instead of writing it as undefined', () => {
      // WHY: `exactOptionalPropertyTypes` makes `{ checkIn: undefined }` a different type
      // from `{}`, and `withTripParams` reads truthiness — an explicit undefined would
      // serialize to nothing anyway, so the two shapes must not both exist in the wild.
      expect(toTripParams(undefined, undefined, 2)).toEqual({ guests: '2' });
    });

    it('carries a half-picked range, because a start with no end is a real state', () => {
      expect(toTripParams('2026-04-12', undefined, 1)).toEqual({
        checkIn: '2026-04-12',
        guests: '1',
      });
    });
  });

  describe('mergeTripParams', () => {
    it('keeps the search the details page was opened from', () => {
      // WHY: a details URL can arrive carrying the search that produced it. Rebuilding the
      // query from the trip alone would erase where the visitor came from on the first
      // calendar click.
      const query = mergeTripParams('city=Lisbon&sort=price_asc', {
        checkIn: '2026-04-12',
        checkOut: '2026-04-16',
        guests: '2',
      });

      expect(new URLSearchParams(query).get('city')).toBe('Lisbon');
      expect(new URLSearchParams(query).get('sort')).toBe('price_asc');
      expect(new URLSearchParams(query).get('checkIn')).toBe('2026-04-12');
    });

    it('deletes a cleared date rather than leaving an empty parameter behind', () => {
      // WHY: `?checkIn=` reads as a date that was chosen and happens to be blank. Absence
      // is the honest encoding of "not picked", and it is what `readTripParams` expects.
      const query = mergeTripParams('checkIn=2026-04-12&checkOut=2026-04-16&guests=2', {
        guests: '2',
      });

      expect(query).toBe('guests=2');
    });

    it('round-trips through the reader it has to agree with', () => {
      const trip = toTripParams('2026-04-12', '2026-04-16', 3);
      const query = mergeTripParams('', trip);

      expect(readTripParams(new URLSearchParams(query))).toEqual(trip);
    });
  });
});
