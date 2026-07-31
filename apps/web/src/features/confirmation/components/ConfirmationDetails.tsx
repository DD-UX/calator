'use client';

import { CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

import type { BookingWithStayModel } from '@calator/schemas/booking';
import { nightsBetween } from '@calator/schemas/date-range';
import { Badge } from '@calator/ui/components/Badge';
import { Button } from '@calator/ui/components/Button';
import { FlexItem } from '@calator/ui/components/FlexItem';

import { MoneyText } from '~/features/common/components/MoneyText.tsx';
import { ROUTES } from '~/features/common/constants/routes.constants.ts';
import {
  formatDateLong,
  formatGuests,
  formatNights,
} from '~/features/common/helpers/date.helpers.ts';

import { BOOKING_STATUS_LABEL } from '../constants/status-label.constants.ts';
import { ConfirmationCode } from './ConfirmationCode.tsx';
import { ConfirmationStayCard } from './ConfirmationStayCard.tsx';
import { ConfirmationSummaryRow } from './ConfirmationSummaryRow.tsx';

/**
 * The booking confirmation screen: success banner, code, summary, and ways onward.
 *
 * All money figures are the server's charged amounts (booking.subtotalCents, etc.), rendered
 * verbatim. Do NOT recompute them client-side — `computeBookingPrice` is for estimating
 * BEFORE a booking exists; once the server has spoken, its numbers are the receipt, and a
 * second calculation is a chance to disagree with it.
 */

export interface ConfirmationDetailsProps {
  booking: BookingWithStayModel;
}

export function ConfirmationDetails({ booking }: ConfirmationDetailsProps) {
  const nights = nightsBetween(booking.checkIn, booking.checkOut);

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <FlexItem direction="col" gap="lg">
        {/* Success banner */}
        <FlexItem
          direction="col"
          align="center"
          gap="md"
          className="bg-success/10 border-success/20 rounded-lg border px-6 py-8 text-center"
        >
          <CheckCircle2 className="text-success size-12" strokeWidth={1.5} aria-hidden="true" />
          <h2 className="text-ink text-2xl font-bold">Booking confirmed</h2>
          <p className="text-ink-muted text-sm">
            Your stay at {booking.stay.name} is confirmed. Here&apos;s your confirmation code:
          </p>
          <ConfirmationCode code={booking.confirmationCode} />
        </FlexItem>

        {/* Booking summary */}
        <FlexItem
          direction="col"
          gap="md"
          className="bg-surface-raised border-border-subtle rounded-lg border p-6"
        >
          <FlexItem align="center" justify="between" className="mb-2">
            <h3 className="text-ink text-lg font-semibold">Booking details</h3>
            <Badge variant="success">{BOOKING_STATUS_LABEL[booking.status]}</Badge>
          </FlexItem>

          <ConfirmationStayCard stay={booking.stay} />

          <div className="border-border my-4 border-t" />

          <FlexItem direction="col" gap="sm">
            <ConfirmationSummaryRow label="Check-in" value={formatDateLong(booking.checkIn)} />
            <ConfirmationSummaryRow label="Check-out" value={formatDateLong(booking.checkOut)} />
            <ConfirmationSummaryRow label="Stay duration" value={formatNights(nights)} />
            <ConfirmationSummaryRow label="Guests" value={formatGuests(booking.guests)} />
            <ConfirmationSummaryRow label="Guest name" value={booking.guestName} />
            <ConfirmationSummaryRow label="Guest email" value={booking.guestEmail} />
          </FlexItem>

          <div className="border-border my-4 border-t" />

          {/* Price breakdown — the server's charged amounts, never recomputed */}
          <FlexItem direction="col" gap="sm">
            <h4 className="text-ink mb-1 text-sm font-semibold">Price breakdown</h4>
            {/* The rate goes through `MoneyText` like every other figure. It used to be
                `× ${nightlyPriceCents / 100}` — cents divided into a float and printed
                bare, without a currency beside it: two of the repo's flat prohibitions in
                one interpolation. It stays in the label rather than being dropped because
                "3 nights" alone already appears above as Stay duration, and a receipt
                that says the same words twice invites the reader to look for the
                difference. */}
            <ConfirmationSummaryRow
              label={
                <>
                  {formatNights(nights)} × <MoneyText cents={booking.stay.nightlyPriceCents} />
                </>
              }
              value={<MoneyText cents={booking.subtotalCents} />}
            />
            <ConfirmationSummaryRow
              label="Cleaning fee"
              value={<MoneyText cents={booking.cleaningFeeCents} />}
            />
            {/* "Taxes (9%)" restated a rate `TAX_RATE` owns server-side. Deriving the
                percentage would need `Math.round` — `0.09 * 100` is 9.000000000000002 in
                JS — and not deriving it means the receipt lies the day the rate moves.
                The line is simply "Taxes"; the cents beside it are the server's figure,
                and it matches what `CheckoutSummary` called the same line. */}
            <ConfirmationSummaryRow
              label="Taxes"
              value={<MoneyText cents={booking.taxesCents} />}
            />
            <div className="border-border my-2 border-t" />
            <ConfirmationSummaryRow
              label="Total charged"
              value={<MoneyText cents={booking.totalCents} className="text-ink font-semibold" />}
              labelClassName="font-semibold"
            />
          </FlexItem>
        </FlexItem>

        {/* Demo note */}
        <FlexItem
          direction="col"
          gap="xs"
          className="bg-surface-sunken border-border-subtle rounded-lg border px-4 py-3 text-sm"
        >
          <p className="text-ink-muted">
            <strong className="text-ink">This is a demo booking.</strong> No email was sent, no card
            was charged. The confirmation code is real and can be used to view this booking again.
          </p>
        </FlexItem>

        {/* Actions */}
        <FlexItem gap="sm" wrap className="mt-4">
          <Button asChild variant="secondary" className="flex-1">
            <Link href={ROUTES.stays}>Back to search</Link>
          </Button>
          <Button asChild className="flex-1">
            <Link href={ROUTES.stay(booking.stay.slug)}>View stay details</Link>
          </Button>
        </FlexItem>
      </FlexItem>
    </div>
  );
}
