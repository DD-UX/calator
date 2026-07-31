import { describe, expect, it } from 'vitest';

import { generateDeterministicGradient, hashString } from './gradient.ts';

describe('hashString', () => {
  it('is deterministic', () => {
    expect(hashString('stay-lisbon-01')).toBe(hashString('stay-lisbon-01'));
  });

  it('separates inputs that differ by one character', () => {
    expect(hashString('stay-lisbon-01')).not.toBe(hashString('stay-lisbon-02'));
  });

  it('is always a non-negative integer', () => {
    // Negative would break the modulo indexing downstream — `arr[-3]` is `undefined`,
    // which is exactly the bug the `Math.abs` exists to prevent.
    for (const input of ['', 'a', 'z'.repeat(500), '🏝️ Ålesund', 'Cluj-Napoca']) {
      const hash = hashString(input);
      expect(Number.isInteger(hash)).toBe(true);
      expect(hash).toBeGreaterThanOrEqual(0);
    }
  });

  it('stays finite for long inputs', () => {
    // The `hash & hash` truncation is what holds this: without it the accumulator drifts
    // out of 32-bit range and the shift stops being well defined.
    expect(Number.isFinite(hashString('x'.repeat(10_000)))).toBe(true);
  });
});

describe('generateDeterministicGradient', () => {
  it('returns the same gradient for the same key', () => {
    const first = generateDeterministicGradient('stay-lisbon-01');
    const second = generateDeterministicGradient('stay-lisbon-01');

    expect(first).toBe(second);
  });

  it('returns a gradient for the empty string', () => {
    // The empty key is the real case, not a contrived one: a stay with no image URL at
    // all reaches this function with `''`, and returning `undefined` there would put the
    // literal string "undefined" into a `background` declaration.
    expect(generateDeterministicGradient('')).toMatch(/^linear-gradient\(/);
  });

  it('only ever uses theme tokens, never literal colours', () => {
    // The design-system invariant, enforced rather than asserted in a comment: a hex or
    // rgb() stop here would be a rectangle that does not re-theme when the user flips to
    // neon.
    const keys = Array.from({ length: 50 }, (_, index) => `stay-${index}`);

    for (const key of keys) {
      const gradient = generateDeterministicGradient(key);
      expect(gradient).toMatch(/^linear-gradient\(135deg, var\(--cal-[a-z-]+\) 0%/);
      expect(gradient).not.toMatch(/#[0-9a-f]{3,8}|rgba?\(|hsla?\(/i);
    }
  });

  it('spreads keys across more than one gradient', () => {
    // Guards against a hash collapse — a broken hash that returned a constant would pass
    // every determinism test above while making the whole grid one colour.
    const distinct = new Set(
      Array.from({ length: 50 }, (_, index) => generateDeterministicGradient(`stay-${index}`)),
    );

    expect(distinct.size).toBeGreaterThan(1);
  });
});
