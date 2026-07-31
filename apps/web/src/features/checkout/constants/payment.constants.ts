/**
 * The magic decline card that triggers client-side payment failure.
 *
 * This is a mock standing in for what a real payment gateway would decide server-side.
 * The checkout form checks for this card number and short-circuits into a decline state
 * before hitting the network — the API does not receive card details.
 */
export const MAGIC_DECLINE_CARD = '4000000000000002';

/**
 * Any other card number is treated as valid in this demo. A real integration would
 * validate format, do Luhn check, etc., but that complexity would only obscure the two
 * recovery paths this screen exists to demonstrate: payment decline and 409 conflict.
 */
