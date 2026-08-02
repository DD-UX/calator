import { describe, expect, it } from 'vitest';

import { fromEuroInput, toEuroInput } from './price-input.helpers.ts';

describe('price-input helpers', () => {
  describe('fromEuroInput', () => {
    /*
     * THE REGRESSION, PINNED. The panel used to hand `Number(draft)` straight to the API,
     * so "100" reached `/api/stays` as 100 CENTS and was compared against
     * `nightly_price_cents`. Seed stays run €69–€260, so a max of "100" matched nothing at
     * all and a min of "100" matched every row — broken one way, inert the other.
     */
    it('should read the box as euros and emit cents', () => {
      expect(fromEuroInput('100')).toBe(10000);
      expect(fromEuroInput('69')).toBe(6900);
    });

    it('should keep the cents of a decimal amount without floating-point drift', () => {
      // 19.99 * 100 is 1998.9999999999998 in IEEE-754. Truncating would lose the cent.
      expect(fromEuroInput('19.99')).toBe(1999);
      expect(fromEuroInput('0.1')).toBe(10);
    });

    it('should treat an empty box as no bound rather than zero', () => {
      // `Number('')` is 0, which is a valid `nonnegative()` price — so a cleared box would
      // have pinned `minPrice=0` into the URL instead of dropping the parameter.
      expect(fromEuroInput('')).toBeUndefined();
      expect(fromEuroInput('   ')).toBeUndefined();
    });

    it('should drop unparseable input rather than serialize NaN into the URL', () => {
      expect(fromEuroInput('abc')).toBeUndefined();
    });

    it('should keep zero, which is a real lower bound', () => {
      expect(fromEuroInput('0')).toBe(0);
    });
  });

  describe('toEuroInput', () => {
    it('should show cents from the URL as euros', () => {
      expect(toEuroInput(10000)).toBe('100');
      expect(toEuroInput(6900)).toBe('69');
      expect(toEuroInput(1999)).toBe('19.99');
    });

    it('should show no bound as an empty box', () => {
      expect(toEuroInput(undefined)).toBe('');
    });

    it('should round-trip whatever the box can produce', () => {
      for (const typed of ['100', '19.99', '0', '260']) {
        const cents = fromEuroInput(typed);

        expect(cents).toBeDefined();
        expect(toEuroInput(cents)).toBe(typed);
      }
    });
  });
});
