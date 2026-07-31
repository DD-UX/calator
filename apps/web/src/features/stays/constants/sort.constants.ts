import type { StaySortType } from '@calator/schemas/constants';

/**
 * Human-readable labels for sort options.
 *
 * The values are the same enum the schema validates and the API processes — one source
 * of truth, displayed in a dropdown.
 */
export const STAY_SORT_LABEL: Record<StaySortType, string> = {
  relevance: 'Best match',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
  rating: 'Highest rated',
} as const;
