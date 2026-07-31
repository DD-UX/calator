import { MAGIC_DECLINE_CARD } from '../constants/payment.constants.ts';

/**
 * Normalize a card number by removing all whitespace and non-digit characters.
 *
 * Users type cards with spaces (`4000 0000 0000 0002`), and the magic decline card
 * check must match regardless of formatting — otherwise only the unspaced form would
 * decline, and a spaced entry of the same card would succeed.
 */
export function normalizeCardNumber(cardNumber: string): string {
  return cardNumber.replace(/\D/g, '');
}

/**
 * Is this card number the magic decline card?
 *
 * WHY THIS FUNCTION EXISTS. A real payment integration decides success/failure
 * server-side after validating with the payment gateway. This mock simulates that
 * decision client-side — the checkout form calls this before submitting, and if it
 * returns true, the form short-circuits into a decline state without hitting the API.
 * The server never receives card details in this demo.
 */
export function isDeclineCard(cardNumber: string): boolean {
  return normalizeCardNumber(cardNumber) === MAGIC_DECLINE_CARD;
}
