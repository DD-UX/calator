'use client';

import { useMemo } from 'react';

import { STAY_TYPE } from '@calator/schemas/constants';
import { todayIso } from '@calator/schemas/date-range';
import { Button } from '@calator/ui/components/Button';
import { Calendar } from '@calator/ui/components/Calendar';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { Input } from '@calator/ui/components/Input';
import { Select } from '@calator/ui/components/Select';

import { toIsoDate, toLocalDate } from '~/features/common/helpers/date.helpers.ts';

import type { StaysFilterDraftType } from '../types/filter-draft.types.ts';
import { STAY_TYPE_LABEL } from '../constants/type.constants.ts';
import { hasCompleteRange } from '../helpers/filter-draft.helpers.ts';

/**
 * The filter controls themselves — every input the panel owns, and nothing else.
 *
 * WHY THIS IS ITS OWN FILE. `StaysFilterSheet` mounts the same controls TWICE: once in
 * the sheet a phone opens, once in the inline panel from `lg` up. They were written out
 * twice, character for character, which is the shape of a bug rather than a layout — the
 * two copies only have to disagree once, and adding a date picker would have meant adding
 * it twice and hoping. Same reasoning, and the same remedy, as
 * `StayDetailsBookingFields`.
 *
 * Fully controlled: it owns no draft state. The sheet above holds the draft, because the
 * draft is what Apply sends and what a resync from the URL replaces.
 */

export interface StaysFilterFieldsProps {
  draft: StaysFilterDraftType;
  onFieldChange: (field: keyof StaysFilterDraftType, value: string) => void;
  /**
   * Both ends at once. A calendar in range mode does not emit one date at a time — it
   * reports the whole selection on every click — so a per-field setter would need two
   * calls and would render the intermediate state in between.
   */
  onRangeChange: (range: Pick<StaysFilterDraftType, 'checkIn' | 'checkOut'>) => void;
}

const TYPE_OPTIONS = [
  { value: '', label: 'Any type' },
  ...Object.values(STAY_TYPE).map((value) => ({
    value,
    label: STAY_TYPE_LABEL[value],
  })),
];

export function StaysFilterFields({ draft, onFieldChange, onRangeChange }: StaysFilterFieldsProps) {
  /**
   * Only the past is closed here, and that is the honest limit of what this calendar can
   * know. The details page can grey out the nights a stay is already booked because it is
   * looking at ONE stay; this panel is filtering two dozen at once, each with its own
   * blackouts, and a day that is taken at half of them is still perfectly bookable at the
   * other half. Disabling it would hide the results the search exists to find. So the grid
   * offers every future day and the RESULT COUNT does the narrowing — which is exactly
   * what `/api/stays` is doing with the range anyway.
   *
   * `toLocalDate(todayIso())`, never `new Date(iso)`: the picker compares against
   * local-midnight days, and `new Date('2026-07-31')` is UTC midnight — the 30th at 21:00
   * in Montevideo. Built that way this calendar disabled today and offered yesterday.
   */
  const disabledDates = useMemo(() => [{ before: toLocalDate(todayIso()) }], []);

  const complete = hasCompleteRange(draft);
  const partial = Boolean(draft.checkIn || draft.checkOut) && !complete;

  /*
   * A HALF-PICKED RANGE STILL HAS TO SHOW ITS ONE END. Handing the grid `undefined` the
   * moment the range is incomplete would un-highlight the day just clicked, so the first
   * click of every selection would look like it had missed.
   */
  const selected = draft.checkIn
    ? {
        from: toLocalDate(draft.checkIn),
        to: draft.checkOut ? toLocalDate(draft.checkOut) : undefined,
      }
    : undefined;

  /*
   * Spread rather than `defaultMonth={… : undefined}` — `exactOptionalPropertyTypes` is
   * on, and the picker's `defaultMonth?: Date` means ABSENT, not `undefined`. Absent is
   * also what we want: it falls back to the current month on its own.
   */
  const openingMonth = draft.checkIn ? { defaultMonth: toLocalDate(draft.checkIn) } : {};

  return (
    <>
      <Select
        label="Type"
        options={TYPE_OPTIONS}
        value={draft.type}
        onValueChange={(value) => onFieldChange('type', value)}
      />

      <Input
        label="City"
        placeholder="e.g. Lisbon"
        value={draft.city}
        onChange={(e) => onFieldChange('city', e.target.value)}
      />

      <FlexItem direction="col" gap="sm">
        <span className="text-ink text-sm font-medium">Price per night (€)</span>
        <FlexItem gap="sm">
          <Input
            aria-label="Minimum price"
            type="number"
            placeholder="Min"
            value={draft.minPrice}
            onChange={(e) => onFieldChange('minPrice', e.target.value)}
          />
          <Input
            aria-label="Maximum price"
            type="number"
            placeholder="Max"
            value={draft.maxPrice}
            onChange={(e) => onFieldChange('maxPrice', e.target.value)}
          />
        </FlexItem>
      </FlexItem>

      <Input
        label="Guests"
        type="number"
        placeholder="1"
        value={draft.guests}
        onChange={(e) => onFieldChange('guests', e.target.value)}
      />

      <FlexItem direction="col" gap="sm">
        <FlexItem align="center" justify="between">
          <span className="text-ink text-sm font-medium">Dates</span>
          {complete && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onRangeChange({ checkIn: '', checkOut: '' })}
            >
              Clear dates
            </Button>
          )}
        </FlexItem>

        {/*
          `min={1}` — A NIGHT, NOT A DAY, AND THE PICKER HAS TO KNOW IT. Left unset,
          react-day-picker's `addToRange` answers the FIRST click with `{ from: d, to: d }`
          — a complete range spanning zero nights. That reads as a finished selection
          everywhere downstream: the hint disappears, Apply pins `checkIn=checkOut` into
          the URL, and `StaysQuerySchema` (which refines `checkIn < checkOut`) rejects the
          request with a 400 the traveller never asked for. With `min={1}` the first click
          leaves `to` undefined, so a lone date stays visibly half-picked until a second
          one closes it.

          `defaultMonth` — a shared `?checkIn=2026-12-20` opens on the current month
          otherwise, with the selection sitting two months out of view and the panel
          looking as though nothing were applied. Only the INITIAL month: after mount the
          traveller is browsing, and yanking the grid back would fight them.
        */}
        <Calendar
          mode="range"
          min={1}
          {...openingMonth}
          selected={selected}
          onSelect={(range) =>
            onRangeChange({
              checkIn: range?.from ? toIsoDate(range.from) : '',
              checkOut: range?.to ? toIsoDate(range.to) : '',
            })
          }
          disabled={disabledDates}
        />

        {/*
          Said out loud rather than left to be discovered. Half a range is not a narrower
          search, it is no search at all — the endpoint ignores it — so a traveller who
          clicked one date and pressed Apply would watch the results not move and have no
          way to know why.
        */}
        {partial && (
          <p className="text-ink-muted text-xs">
            Pick both dates to filter by availability — one on its own does nothing.
          </p>
        )}
      </FlexItem>
    </>
  );
}
