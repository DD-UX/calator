import { describe, expect, it } from 'vitest';

import { TAX_RATE } from './constants.ts';
import { centsToEuros, computeBookingPrice, eurosToCents, formatMoney } from './money.ts';

describe('eurosToCents / centsToEuros', () => {
  it('rounds instead of truncating, so a decimal keeps its cents', () => {
    // 19.99 * 100 is 1998.9999999999998 in IEEE-754 — `Math.trunc` would drop a cent, and
    // "a booking total that is a cent off is a bug report you cannot reproduce".
    expect(eurosToCents(19.99)).toBe(1999);
    expect(eurosToCents(0.1)).toBe(10);
    expect(eurosToCents(0.29)).toBe(29);
  });

  it('always produces an integer, which is what the schemas demand', () => {
    for (const euros of [0, 1, 69, 19.99, 260.5]) {
      expect(Number.isInteger(eurosToCents(euros))).toBe(true);
    }
  });

  it('round-trips through both directions', () => {
    for (const euros of [0, 1, 69, 19.99, 260.5]) {
      expect(centsToEuros(eurosToCents(euros))).toBe(euros);
    }
  });
});

describe('computeBookingPrice', () => {
  const base = { nightlyPriceCents: 12_500, cleaningFeeCents: 4_000 };

  it('charges nights, not days', () => {
    const price = computeBookingPrice({ ...base, checkIn: '2025-03-01', checkOut: '2025-03-05' });
    expect(price.nights).toBe(4);
    expect(price.subtotalCents).toBe(50_000);
  });

  it('taxes the subtotal plus the cleaning fee', () => {
    const price = computeBookingPrice({ ...base, checkIn: '2025-03-01', checkOut: '2025-03-05' });
    expect(price.taxesCents).toBe(Math.round(54_000 * TAX_RATE));
  });

  it('always adds up — the parts equal the whole', () => {
    const price = computeBookingPrice({ ...base, checkIn: '2025-03-01', checkOut: '2025-03-08' });
    expect(price.subtotalCents + price.cleaningFeeCents + price.taxesCents).toBe(price.totalCents);
  });

  /**
   * Rounding once at the end is a decision, not an accident: rounding each line
   * separately lets the visible parts stop summing to the visible total.
   */
  it('rounds once, so no cent goes missing across many nights', () => {
    for (let nights = 1; nights <= 30; nights += 1) {
      const price = computeBookingPrice({
        nightlyPriceCents: 9_999,
        cleaningFeeCents: 3_333,
        checkIn: '2025-03-01',
        checkOut: `2025-03-${String(1 + nights).padStart(2, '0')}`,
      });
      expect(price.subtotalCents + price.cleaningFeeCents + price.taxesCents).toBe(
        price.totalCents,
      );
    }
  });

  it('returns integers throughout — no floating-point money escapes', () => {
    const price = computeBookingPrice({
      nightlyPriceCents: 8_333,
      cleaningFeeCents: 1_777,
      checkIn: '2025-03-01',
      checkOut: '2025-03-04',
    });
    for (const value of Object.values(price)) {
      expect(Number.isInteger(value)).toBe(true);
    }
  });

  it('handles a free cleaning fee', () => {
    const price = computeBookingPrice({
      nightlyPriceCents: 10_000,
      cleaningFeeCents: 0,
      checkIn: '2025-03-01',
      checkOut: '2025-03-02',
    });
    expect(price.cleaningFeeCents).toBe(0);
    expect(price.totalCents).toBe(10_000 + Math.round(10_000 * TAX_RATE));
  });
});

describe('formatMoney', () => {
  it('drops the decimals on a whole amount and keeps them otherwise', () => {
    expect(formatMoney(12_500, 'EUR')).toBe('€125');
    expect(formatMoney(12_550, 'EUR')).toBe('€125.50');
  });
});
