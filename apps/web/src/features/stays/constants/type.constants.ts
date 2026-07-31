import type { StayTypeType } from '@calator/schemas/constants';

/**
 * Human-readable labels for stay type filters.
 *
 * The values come from the same enum the schema validates.
 */
export const STAY_TYPE_LABEL: Record<StayTypeType, string> = {
  hotel: 'Hotel',
  apartment: 'Apartment',
  cabin: 'Cabin',
  unique: 'Unique',
} as const;
