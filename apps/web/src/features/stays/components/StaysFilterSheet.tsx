'use client';

import { Filter, X } from 'lucide-react';
import { useState } from 'react';

import { STAY_TYPE } from '@calator/schemas/constants';
import { Button } from '@calator/ui/components/Button';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { Input } from '@calator/ui/components/Input';
import { Select } from '@calator/ui/components/Select';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@calator/ui/components/Sheet';

import type { StaysFilterDraftType, StaysFiltersType } from '../types/filter-draft.types.ts';
import { STAY_TYPE_LABEL } from '../constants/type.constants.ts';
import {
  appliedSignature,
  EMPTY_DRAFT,
  fromDraft,
  toDraft,
} from '../helpers/filter-draft.helpers.ts';

/**
 * The filter panel — a Sheet on mobile, inline from `lg` up.
 *
 * DRAFT vs APPLIED: the panel holds DRAFT edits in local state. Only when Apply is
 * pressed does the draft write to the URL (the single source of truth for applied
 * filters). A traveller can type a price, decide against it, close the sheet, and that
 * unapplied edit stays gone — it never reached the URL, so it never reached the API.
 *
 * WHY A SEPARATE COMPONENT: this is the one place in the feature that holds stateful
 * draft logic. Extracting it here keeps the page component thin (import and compose
 * only, per AGENTS.md).
 *
 * PRICE IS IN CENTS ON THE WIRE AND EUROS IN THE BOX. `filters.minPrice`/`maxPrice`
 * arrive from the URL in cents, because that is what `/api/stays` compares against
 * `nightly_price_cents`; the inputs are labelled `(€)` and hold euros, because that is
 * what a person types. `price-input.helpers.ts` is the only crossing between the two —
 * see the regression note there.
 */

export interface StaysFilterSheetProps {
  /** The applied filters from the URL — the draft's initial state. */
  filters: StaysFiltersType;
  onApply: (filters: StaysFiltersType) => void;
  onClear: () => void;
}

const TYPE_OPTIONS = [
  { value: '', label: 'Any type' },
  ...Object.values(STAY_TYPE).map((value) => ({
    value,
    label: STAY_TYPE_LABEL[value],
  })),
];

export function StaysFilterSheet({ filters, onApply, onClear }: StaysFilterSheetProps) {
  const [open, setOpen] = useState(false);

  // Draft state — local until Apply is pressed.
  const [draft, setDraft] = useState(() => toDraft(filters));

  /*
   * RESYNC WHEN THE URL MOVES UNDERNEATH US. Applied filters can change without this
   * panel being touched: the empty state's "Clear all filters" button calls the page's
   * clear handler directly, and the back button rewrites the query too. `useState` only
   * reads its initial value once, so the desktop panel — which never unmounts and never
   * fires `onOpenChange` — went on displaying filters that were no longer applied.
   *
   * This is React's documented "adjust state when a prop changes" pattern: compare against
   * the previous value during render and set state immediately, so the stale draft is
   * never painted. Not an effect — an effect would render the wrong values first and
   * correct them in a second pass.
   */
  const signature = appliedSignature(filters);
  const [syncedSignature, setSyncedSignature] = useState(signature);

  if (signature !== syncedSignature) {
    setSyncedSignature(signature);
    setDraft(toDraft(filters));
  }

  const setDraftField = (field: keyof StaysFilterDraftType, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const handleApply = () => {
    onApply(fromDraft(draft));
    setOpen(false);
  };

  const handleClear = () => {
    setDraft(EMPTY_DRAFT);
    onClear();
    setOpen(false);
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    // Reopening discards unapplied edits — the sheet reflects what is actually applied.
    if (newOpen) setDraft(toDraft(filters));
  };

  const content = (
    <>
      <FlexItem direction="col" gap="md" className="flex-1 overflow-y-auto p-6">
        <Select
          label="Type"
          options={TYPE_OPTIONS}
          value={draft.type}
          onValueChange={(value) => setDraftField('type', value)}
        />

        <Input
          label="City"
          placeholder="e.g. Lisbon"
          value={draft.city}
          onChange={(e) => setDraftField('city', e.target.value)}
        />

        <FlexItem direction="col" gap="sm">
          <span className="text-ink text-sm font-medium">Price per night (€)</span>
          <FlexItem gap="sm">
            <Input
              aria-label="Minimum price"
              type="number"
              placeholder="Min"
              value={draft.minPrice}
              onChange={(e) => setDraftField('minPrice', e.target.value)}
            />
            <Input
              aria-label="Maximum price"
              type="number"
              placeholder="Max"
              value={draft.maxPrice}
              onChange={(e) => setDraftField('maxPrice', e.target.value)}
            />
          </FlexItem>
        </FlexItem>

        <Input
          label="Guests"
          type="number"
          placeholder="1"
          value={draft.guests}
          onChange={(e) => setDraftField('guests', e.target.value)}
        />
      </FlexItem>

      <SheetFooter>
        <Button variant="ghost" onClick={handleClear}>
          Clear all
        </Button>
        <Button onClick={handleApply}>Apply</Button>
      </SheetFooter>
    </>
  );

  return (
    <>
      {/* Mobile: Sheet behind a trigger */}
      <div className="lg:hidden">
        <Sheet open={open} onOpenChange={handleOpenChange}>
          <SheetTrigger asChild>
            <Button variant="secondary" size="md">
              <Filter className="h-4 w-4" />
              Filters
            </Button>
          </SheetTrigger>
          <SheetContent side="left">
            <SheetHeader>
              <SheetTitle>Filters</SheetTitle>
              <SheetClose />
            </SheetHeader>
            {content}
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop: inline panel */}
      <div className="hidden lg:block lg:w-64">
        <FlexItem
          direction="col"
          gap="md"
          className="border-border bg-surface-raised rounded-lg border p-6"
        >
          <FlexItem align="center" justify="between">
            <h2 className="text-ink text-lg font-semibold">Filters</h2>
            <Button variant="ghost" size="sm" onClick={handleClear}>
              <X className="h-4 w-4" />
              Clear
            </Button>
          </FlexItem>

          <Select
            label="Type"
            options={TYPE_OPTIONS}
            value={draft.type}
            onValueChange={(value) => setDraftField('type', value)}
          />

          <Input
            label="City"
            placeholder="e.g. Lisbon"
            value={draft.city}
            onChange={(e) => setDraftField('city', e.target.value)}
          />

          <FlexItem direction="col" gap="sm">
            <span className="text-ink text-sm font-medium">Price per night (€)</span>
            <FlexItem gap="sm">
              <Input
                aria-label="Minimum price"
                type="number"
                placeholder="Min"
                value={draft.minPrice}
                onChange={(e) => setDraftField('minPrice', e.target.value)}
              />
              <Input
                aria-label="Maximum price"
                type="number"
                placeholder="Max"
                value={draft.maxPrice}
                onChange={(e) => setDraftField('maxPrice', e.target.value)}
              />
            </FlexItem>
          </FlexItem>

          <Input
            label="Guests"
            type="number"
            placeholder="1"
            value={draft.guests}
            onChange={(e) => setDraftField('guests', e.target.value)}
          />

          <Button onClick={handleApply} className="mt-2">
            Apply
          </Button>
        </FlexItem>
      </div>
    </>
  );
}
