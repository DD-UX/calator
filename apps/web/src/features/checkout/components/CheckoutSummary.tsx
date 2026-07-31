import Image from 'next/image';

import type { IsoDateType } from '@calator/schemas/date-range';
import type { BookingPriceBreakdown } from '@calator/schemas/money';
import type { StayModel } from '@calator/schemas/stay';
import { FlexItem } from '@calator/ui/components/FlexItem';

import { MoneyText } from '~/features/common/components/MoneyText.tsx';
import {
  formatDateRange,
  formatGuests,
  formatNights,
} from '~/features/common/helpers/date.helpers.ts';

/**
 * Booking summary — the stay, dates, guests, and price breakdown.
 *
 * Displays what is being booked and how the total was computed, using the same
 * `computeBookingPrice` function the server uses (passed in as `priceBreakdown`).
 * The total is labelled as an estimate that the server confirms, because the server
 * is the source of truth for price (AGENTS.md).
 */

export interface CheckoutSummaryProps {
  stay: Pick<StayModel, 'name' | 'images' | 'city' | 'type'>;
  checkIn: IsoDateType;
  checkOut: IsoDateType;
  guests: number;
  priceBreakdown: BookingPriceBreakdown;
}

export function CheckoutSummary({
  stay,
  checkIn,
  checkOut,
  guests,
  priceBreakdown,
}: CheckoutSummaryProps) {
  const { nights, subtotalCents, cleaningFeeCents, taxesCents, totalCents } = priceBreakdown;

  return (
    <FlexItem
      direction="col"
      gap="md"
      className="border-border-subtle bg-surface rounded-xl border p-6"
    >
      <h2 className="text-ink text-lg font-semibold">Booking summary</h2>

      {/* Stay card */}
      <FlexItem gap="sm" align="start">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-lg">
          <Image
            src={stay.images[0] ?? ''}
            alt=""
            fill
            sizes="80px"
            className="object-cover"
            aria-hidden="true"
          />
        </div>
        <FlexItem direction="col" gap="xs">
          <h3 className="text-ink text-base font-semibold">{stay.name}</h3>
          <p className="text-ink-muted text-sm">
            {stay.type} · {stay.city}
          </p>
        </FlexItem>
      </FlexItem>

      {/* Trip details */}
      <FlexItem direction="col" gap="xs" className="border-border-subtle border-t pt-4">
        <FlexItem justify="between">
          <span className="text-ink-muted text-sm">Dates</span>
          <span className="text-ink text-sm font-medium">{formatDateRange(checkIn, checkOut)}</span>
        </FlexItem>
        <FlexItem justify="between">
          <span className="text-ink-muted text-sm">Guests</span>
          <span className="text-ink text-sm font-medium">{formatGuests(guests)}</span>
        </FlexItem>
      </FlexItem>

      {/* Price breakdown */}
      <FlexItem direction="col" gap="xs" className="border-border-subtle border-t pt-4">
        <FlexItem justify="between">
          <span className="text-ink-muted text-sm">{formatNights(nights)}</span>
          <MoneyText cents={subtotalCents} className="text-ink text-sm" />
        </FlexItem>
        <FlexItem justify="between">
          <span className="text-ink-muted text-sm">Cleaning fee</span>
          <MoneyText cents={cleaningFeeCents} className="text-ink text-sm" />
        </FlexItem>
        <FlexItem justify="between">
          <span className="text-ink-muted text-sm">Taxes</span>
          <MoneyText cents={taxesCents} className="text-ink text-sm" />
        </FlexItem>
        <FlexItem justify="between" className="border-border-subtle border-t pt-3">
          <span className="text-ink text-base font-semibold">Total (estimated)</span>
          <MoneyText cents={totalCents} className="text-ink text-lg font-bold" />
        </FlexItem>
      </FlexItem>

      {/* Estimate disclaimer */}
      <p className="text-ink-muted text-xs">
        The final total will be confirmed by the server at booking time.
      </p>
    </FlexItem>
  );
}
