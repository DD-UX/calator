import type { StayTypeType } from '@calator/schemas/constants';
import { STAY_TYPE } from '@calator/schemas/constants';

/**
 * Format a stay type for display.
 *
 * Pure function, no React — belongs in helpers/ not components/.
 * Lookup rather than ternary chain (AGENTS.md).
 */

const STAY_TYPE_LABELS: Record<StayTypeType, string> = {
  [STAY_TYPE.hotel]: 'Hotel',
  [STAY_TYPE.apartment]: 'Apartment',
  [STAY_TYPE.cabin]: 'Cabin',
  [STAY_TYPE.unique]: 'Unique Stay',
};

export function formatStayType(type: StayTypeType): string {
  return STAY_TYPE_LABELS[type] ?? type;
}
