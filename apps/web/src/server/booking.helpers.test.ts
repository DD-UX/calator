import { describe, expect, it } from 'vitest';

import { ConfirmationCodeSchema } from '@calator/schemas/booking';

import { generateConfirmationCode } from './booking.helpers.ts';

/**
 * Tests for booking helpers.
 *
 * The confirmation code generator is pure and synchronous, so it can be tested without
 * mocking anything.
 */
describe('booking helpers', () => {
  it('generates valid confirmation codes', () => {
    // Generate a few codes and verify they all match the schema
    for (let i = 0; i < 10; i++) {
      const code = generateConfirmationCode();
      const result = ConfirmationCodeSchema.safeParse(code);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe(code);
        expect(code).toMatch(/^CAL-[2-9A-HJ-NP-Z]{6}$/);
      }
    }
  });

  it('generates codes with the correct prefix', () => {
    const code = generateConfirmationCode();
    expect(code.startsWith('CAL-')).toBe(true);
  });

  it('generates codes without ambiguous characters', () => {
    // Run enough times that a random code would very likely contain I, O, 0, or 1 if they
    // were allowed.
    const forbidden = /[IO01]/;

    for (let i = 0; i < 100; i++) {
      const code = generateConfirmationCode();
      expect(code).not.toMatch(forbidden);
    }
  });
});
