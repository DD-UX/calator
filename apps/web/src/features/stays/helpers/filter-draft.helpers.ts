import type { StayTypeType } from '@calator/schemas/constants';

import type { StaysFilterDraftType, StaysFiltersType } from '../types/filter-draft.types.ts';
import { fromEuroInput, toEuroInput } from './price-input.helpers.ts';

/**
 * The two directions between APPLIED filters (the URL) and the panel's DRAFT (the inputs).
 *
 * There is exactly one definition of each direction on purpose. The mapping used to exist
 * twice inside the component — once in the `useState` initialisers, once in a `resetDraft`
 * that had to be kept in step by hand — which is the shape of a bug waiting to be written:
 * the two copies only have to disagree once.
 */

export const EMPTY_DRAFT: StaysFilterDraftType = {
  type: '',
  city: '',
  minPrice: '',
  maxPrice: '',
  guests: '',
  checkIn: '',
  checkOut: '',
};

export function toDraft(filters: StaysFiltersType): StaysFilterDraftType {
  return {
    type: filters.type ?? '',
    city: filters.city ?? '',
    minPrice: toEuroInput(filters.minPrice),
    maxPrice: toEuroInput(filters.maxPrice),
    guests: filters.guests?.toString() ?? '',
    checkIn: filters.checkIn ?? '',
    checkOut: filters.checkOut ?? '',
  };
}

/**
 * At least one night between the two ends — the only definition of "these dates are a
 * filter". Both halves of that sentence are load-bearing.
 *
 * BOTH ENDS: `/api/stays` narrows by availability ONLY when it has both — probed with a
 * lone `checkIn` it returns every stay, unfiltered. So a half-picked range is not a
 * weaker filter, it is no filter at all, and the panel and `fromDraft` must agree about
 * that or one will say something the other contradicts — the panel promising a narrowed
 * search while `fromDraft` quietly drops it, or worse, an inert `checkIn` pinned into the
 * URL and handed onward to the stay card's details link.
 *
 * AND A NIGHT BETWEEN THEM: ranges are half-open `[checkIn, checkOut)`, so `checkIn ===
 * checkOut` is zero nights — not a short stay, an empty one. `StaysQuerySchema` refines
 * `checkIn < checkOut` and answers anything else with a 400, so treating a same-day pair
 * as complete would let the panel post a request the API is guaranteed to refuse.
 */
export function hasCompleteRange(
  draft: Pick<StaysFilterDraftType, 'checkIn' | 'checkOut'>,
): boolean {
  return Boolean(draft.checkIn && draft.checkOut) && draft.checkIn < draft.checkOut;
}

export function fromDraft(draft: StaysFilterDraftType): StaysFiltersType {
  const hasRange = hasCompleteRange(draft);

  return {
    type: draft.type ? (draft.type as StayTypeType) : undefined,
    city: draft.city || undefined,
    minPrice: fromEuroInput(draft.minPrice),
    maxPrice: fromEuroInput(draft.maxPrice),
    guests: draft.guests ? Number(draft.guests) : undefined,
    checkIn: hasRange ? draft.checkIn : undefined,
    checkOut: hasRange ? draft.checkOut : undefined,
  };
}

/**
 * A comparable stamp of the APPLIED filters, so the panel can notice that the URL moved
 * underneath it. The `filters` prop is a fresh object on every render — comparing it by
 * identity would resync the draft constantly and wipe out edits mid-typing — so the
 * comparison has to be over the values.
 */
export function appliedSignature(filters: StaysFiltersType): string {
  return JSON.stringify([
    filters.type,
    filters.city,
    filters.minPrice,
    filters.maxPrice,
    filters.guests,
    filters.checkIn,
    filters.checkOut,
  ]);
}
