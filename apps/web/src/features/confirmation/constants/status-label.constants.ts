import type { BookingStatusType } from '@calator/schemas/constants';

/**
 * What a booking's status is called when a traveller reads it.
 *
 * The receipt rendered `{booking.status}` directly, which put a wire value on screen —
 * lowercase, and free to change the moment the enum is renamed for a reason that has
 * nothing to do with English. `cancelled_by_host` would have shipped verbatim.
 *
 * Typed as a total `Record`, so adding a status to `BOOKING_STATUS` fails the typecheck
 * here rather than silently rendering a key. Today the map has one entry because the
 * domain has one status — that is a fact about the product, not a reason to skip the
 * indirection.
 */
export const BOOKING_STATUS_LABEL: Record<BookingStatusType, string> = {
  confirmed: 'Confirmed',
};
