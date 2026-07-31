'use client';

import type { StaySortType } from '@calator/schemas/constants';
import type { SelectOptionType } from '@calator/ui/components/Select';
import { STAY_SORT } from '@calator/schemas/constants';
import { Select } from '@calator/ui/components/Select';

import { STAY_SORT_LABEL } from '../constants/sort.constants.ts';

/**
 * The sort dropdown — value from the URL, updates on change.
 *
 * The options are the same enum the schema validates, rendered with human-readable
 * labels. One source of truth for the list, displayed in a dropdown.
 */

export interface StaysSortSelectProps {
  value: StaySortType;
  onValueChange: (value: StaySortType) => void;
  className?: string;
}

const SORT_OPTIONS: SelectOptionType[] = Object.values(STAY_SORT).map((value) => ({
  value,
  label: STAY_SORT_LABEL[value],
}));

export function StaysSortSelect({ value, onValueChange, className }: StaysSortSelectProps) {
  return (
    <Select
      label="Sort by"
      options={SORT_OPTIONS}
      value={value}
      onValueChange={(newValue) => onValueChange(newValue as StaySortType)}
      {...(className ? { className } : {})}
    />
  );
}
