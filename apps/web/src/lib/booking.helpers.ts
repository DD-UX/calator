import { CONFIRMATION_CODE_ALPHABET } from '@calator/schemas/booking';

/**
 * Generates a human-friendly confirmation code: `CAL-7F3K9Q`.
 *
 * The alphabet excludes I, O, 0, and 1 — a confirmation code gets read aloud and typed
 * by hand, and "was that an O or a zero?" is a support ticket.
 *
 * Extracted as a pure helper so it can be unit-tested separately from the route handler.
 */
export function generateConfirmationCode(): string {
  const chars = Array.from({ length: 6 }, () => {
    const index = Math.floor(Math.random() * CONFIRMATION_CODE_ALPHABET.length);
    return CONFIRMATION_CODE_ALPHABET[index];
  });

  return `CAL-${chars.join('')}`;
}
