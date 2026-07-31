import type { IsoDateType } from '@calator/schemas/date-range';

/**
 * A half-chosen trip.
 *
 * Both ends are optional because a range picker spends most of its life mid-selection:
 * one tap sets the arrival and leaves the departure unknown, and the panel has to be
 * able to hold that. `DateRangeSchema` in `@calator/schemas` deliberately does NOT allow
 * it — that type is what a COMPLETE range looks like on the wire, and widening it to
 * please a UI would let a half-booking reach the server.
 *
 * The explicit `| undefined` is required, not decorative: the repo runs
 * `exactOptionalPropertyTypes`, under which a bare `checkIn?: IsoDateType` means "may be
 * absent" but NOT "may be present and undefined" — and clearing a range hands back
 * exactly that.
 */
export interface TripRangeType {
  checkIn?: IsoDateType | undefined;
  checkOut?: IsoDateType | undefined;
}
