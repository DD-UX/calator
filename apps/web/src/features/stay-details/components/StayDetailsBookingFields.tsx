'use client';

import type { BookingPriceBreakdown } from '@calator/schemas/money';
import type { StayDetailModel } from '@calator/schemas/stay';
import type { CalendarProps } from '@calator/ui/components/Calendar';
import { TAX_RATE } from '@calator/schemas/constants';
import { Calendar } from '@calator/ui/components/Calendar';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { Input } from '@calator/ui/components/Input';

import type { TripRangeType } from '~/features/stay-details/types/trip.types.ts';
import { MoneyText } from '~/features/common/components/MoneyText.tsx';
import { toIsoDate, toLocalDate } from '~/features/common/helpers/date.helpers.ts';

/**
 * The controls that turn a stay into a trip: dates, guests, and what it would cost.
 *
 * WHY THIS IS ITS OWN FILE. It is rendered TWICE — inside the desktop side panel and
 * inside the sheet the phone's bottom bar opens — and those two are not variants of one
 * layout, they are the same instrument mounted in two places. It lived inline in the
 * desktop panel until a phone-sized browser showed what that cost: the calendar sat
 * inside `hidden lg:block`, so on a phone there was no way to choose dates at all, and
 * Reserve was permanently disabled unless dates happened to arrive in the URL. The whole
 * golden path was unreachable below 1024px.
 *
 * Fully controlled: it owns no state. The panel above it holds the trip, because the
 * bottom bar needs the same numbers to print a total, and two copies of a draft that
 * must agree is a bug waiting for a slow render.
 */

export interface StayDetailsBookingFieldsProps {
  nightlyPriceCents: StayDetailModel['nightlyPriceCents'];
  cleaningFeeCents: StayDetailModel['cleaningFeeCents'];
  maxGuests: StayDetailModel['maxGuests'];
  checkIn: TripRangeType['checkIn'];
  checkOut: TripRangeType['checkOut'];
  guests: number;
  /**
   * Past days plus the ranges availability says are taken. Typed off the Calendar's own
   * prop rather than importing `react-day-picker`'s `Matcher`: the picker is `ui`'s
   * dependency, and reaching around a package to its transitive deps is how a hoisting
   * change becomes a compile error in an app that never asked for the library.
   */
  disabledDates: CalendarProps['disabled'];
  /** `null` until both ends of the range are chosen — there is no price for half a trip. */
  price: BookingPriceBreakdown | null;
  /**
   * How many months the calendar shows. Decided by the MOUNT, not by the viewport, because
   * the two mounts have very different amounts of room at the same window size: the desktop
   * side panel is a third of a column and fits one month at any width, while the sheet below
   * `lg` is the full window and fits two as soon as the window does. Defaults to one — the
   * size that fits everywhere.
   */
  numberOfMonths?: number;
  onRangeChange: (range: TripRangeType) => void;
  onGuestsChange: (guests: number) => void;
}

export function StayDetailsBookingFields({
  nightlyPriceCents,
  cleaningFeeCents,
  maxGuests,
  checkIn,
  checkOut,
  guests,
  disabledDates,
  price,
  numberOfMonths = 1,
  onRangeChange,
  onGuestsChange,
}: StayDetailsBookingFieldsProps) {
  return (
    <FlexItem direction="col" gap="lg">
      <div>
        <Calendar
          mode="range"
          selected={
            checkIn && checkOut
              ? { from: toLocalDate(checkIn), to: toLocalDate(checkOut) }
              : undefined
          }
          onSelect={(range) =>
            onRangeChange({
              checkIn: range?.from ? toIsoDate(range.from) : undefined,
              checkOut: range?.to ? toIsoDate(range.to) : undefined,
            })
          }
          disabled={disabledDates}
          numberOfMonths={numberOfMonths}
        />
        {price && (
          <p className="text-ink-muted mt-2 text-center text-sm">
            {price.nights} {price.nights === 1 ? 'night' : 'nights'}
          </p>
        )}
      </div>

      <Input
        type="number"
        label="Guests"
        value={guests}
        onChange={(event) => onGuestsChange(parseInt(event.target.value, 10) || 1)}
        min={1}
        max={maxGuests}
        hint={`Max ${maxGuests} ${maxGuests === 1 ? 'guest' : 'guests'}`}
      />

      {price && (
        <FlexItem direction="col" gap="sm" className="border-border-subtle border-t pt-4">
          <FlexItem justify="between">
            <span className="text-ink-muted text-sm">
              <MoneyText cents={nightlyPriceCents} /> × {price.nights}{' '}
              {price.nights === 1 ? 'night' : 'nights'}
            </span>
            <MoneyText cents={price.subtotalCents} className="text-ink text-sm" />
          </FlexItem>
          <FlexItem justify="between">
            <span className="text-ink-muted text-sm">Cleaning fee</span>
            <MoneyText cents={cleaningFeeCents} className="text-ink text-sm" />
          </FlexItem>
          <FlexItem justify="between">
            <span className="text-ink-muted text-sm">Tax ({(TAX_RATE * 100).toFixed(0)}%)</span>
            <MoneyText cents={price.taxesCents} className="text-ink text-sm" />
          </FlexItem>
          <FlexItem justify="between" className="border-border-subtle border-t pt-2">
            <span className="text-ink font-semibold">Total</span>
            <MoneyText cents={price.totalCents} className="text-ink font-bold" />
          </FlexItem>
          <p className="text-ink-muted text-xs">
            This is an estimate. The final total will be confirmed at checkout.
          </p>
        </FlexItem>
      )}
    </FlexItem>
  );
}
