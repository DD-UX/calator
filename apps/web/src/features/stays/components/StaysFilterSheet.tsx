'use client';

import { Filter, X } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@calator/ui/components/Button';
import { FlexItem } from '@calator/ui/components/FlexItem';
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
import {
  appliedSignature,
  EMPTY_DRAFT,
  fromDraft,
  toDraft,
} from '../helpers/filter-draft.helpers.ts';
import { StaysFilterFields } from './StaysFilterFields.tsx';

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
 * THIS FILE OWNS THE DRAFT AND THE CHROME; `StaysFilterFields` owns the controls. The
 * two mounts below are the same instrument in two frames — a sheet with a footer, and a
 * card with an Apply button — so the fields are built ONCE, above, and rendered into
 * both. They used to be written out twice in full, which is why the calendar could not be
 * added without adding it twice.
 *
 * PRICE IS IN CENTS ON THE WIRE AND EUROS IN THE BOX. `filters.minPrice`/`maxPrice`
 * arrive from the URL in cents, because that is what `/api/stays` compares against
 * `nightly_price_cents`; the inputs are labelled `(€)` and hold euros, because that is
 * what a person types. `price-input.helpers.ts` is the only crossing between the two —
 * see the regression note there. The DATES cross nothing: `YYYY-MM-DD` all the way from
 * the calendar to the query string.
 */

export interface StaysFilterSheetProps {
  /** The applied filters from the URL — the draft's initial state. */
  filters: StaysFiltersType;
  onApply: (filters: StaysFiltersType) => void;
  onClear: () => void;
}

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

  const setDraftRange = (range: Pick<StaysFilterDraftType, 'checkIn' | 'checkOut'>) => {
    setDraft((current) => ({ ...current, ...range }));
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

  const fields = (
    <StaysFilterFields draft={draft} onFieldChange={setDraftField} onRangeChange={setDraftRange} />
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
            <FlexItem direction="col" gap="md" className="flex-1 overflow-y-auto p-6">
              {fields}
            </FlexItem>
            <SheetFooter>
              <Button variant="ghost" onClick={handleClear}>
                Clear all
              </Button>
              <Button onClick={handleApply}>Apply</Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>

      {/*
        Desktop: inline panel. `lg:w-84` (336px) rather than the 256px it was, because the
        calendar joined the panel and a month has an intrinsic width: seven `w-9` columns
        plus the picker's own padding is 276px, and the panel's `p-6` takes 48 more. At the
        old width the grid would simply have hung out of the card.
      */}
      <div className="hidden lg:block lg:w-84">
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

          {fields}

          <Button onClick={handleApply} className="mt-2">
            Apply
          </Button>
        </FlexItem>
      </div>
    </>
  );
}
