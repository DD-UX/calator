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
};

export function toDraft(filters: StaysFiltersType): StaysFilterDraftType {
  return {
    type: filters.type ?? '',
    city: filters.city ?? '',
    minPrice: toEuroInput(filters.minPrice),
    maxPrice: toEuroInput(filters.maxPrice),
    guests: filters.guests?.toString() ?? '',
  };
}

export function fromDraft(draft: StaysFilterDraftType): StaysFiltersType {
  return {
    type: draft.type ? (draft.type as StayTypeType) : undefined,
    city: draft.city || undefined,
    minPrice: fromEuroInput(draft.minPrice),
    maxPrice: fromEuroInput(draft.maxPrice),
    guests: draft.guests ? Number(draft.guests) : undefined,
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
  ]);
}
