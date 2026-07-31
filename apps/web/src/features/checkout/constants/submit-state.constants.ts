/**
 * How the last submit attempt ended.
 *
 * A named state rather than the error message itself. The first version of this screen
 * branched on `submitError === ERROR_MESSAGE_BY_STATUS[409]` — comparing against display
 * copy, so rewording a sentence for a traveller silently rewired which recovery UI they
 * got. The wording is a rendering concern; which of the three outcomes happened is not.
 *
 * `declined` and `conflict` are separate because they are recovered from differently:
 * a decline is fixed on this page with a different card, a conflict cannot be fixed here
 * at all and needs the traveller sent back to the calendar.
 */
export const CHECKOUT_SUBMIT_STATE = {
  idle: 'idle',
  declined: 'declined',
  conflict: 'conflict',
  failed: 'failed',
} as const;

export type CheckoutSubmitStateType =
  (typeof CHECKOUT_SUBMIT_STATE)[keyof typeof CHECKOUT_SUBMIT_STATE];
