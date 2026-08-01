'use client';

import { Copy, Printer } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import type { BookingWithStayModel } from '@calator/schemas/booking';
import { nightsBetween } from '@calator/schemas/date-range';
import { Button } from '@calator/ui/components/Button';
import { Card } from '@calator/ui/components/Card';
import { FlexItem } from '@calator/ui/components/FlexItem';

import { MoneyText } from '~/features/common/components/MoneyText.tsx';
import { ROUTES } from '~/features/common/constants/routes.constants.ts';
import { formatDateLongParts } from '~/features/common/helpers/date.helpers.ts';

import { usePrintOrigin } from '../hooks/usePrintOrigin.ts';

/**
 * The eTicket confirmation — a keepable, printable travel document modelled on a real
 * ticket's anatomy. Header (confirmed + code), trip block (two ends joined by a route
 * line), itemized price table, footer (guest name + CTAs including print).
 *
 * All money figures are the server's verbatim — never recomputed client-side.
 */

export interface ConfirmationTicketProps {
  booking: BookingWithStayModel;
  guestName: string;
}

export function ConfirmationTicket({ booking, guestName }: ConfirmationTicketProps) {
  // Tells the print stylesheet which host this ticket was printed from, so the stay link
  // survives onto paper as somewhere a reader can actually go.
  usePrintOrigin();

  const nights = nightsBetween(booking.checkIn, booking.checkOut);
  // Asked for as parts, not split out of a formatted string: `en-IE` renders
  // "Wed 10 June 2026" with no comma, so splitting on one left the big line blank.
  const checkIn = formatDateLongParts(booking.checkIn);
  const checkOut = formatDateLongParts(booking.checkOut);
  const imageUrl = booking.stay.images[0] ?? 'https://picsum.photos/seed/default/400/300';

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(booking.confirmationCode);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="confirmation-ticket-page container mx-auto max-w-4xl px-4 py-8">
      <Card className="confirmation-ticket bg-surface border-border overflow-hidden rounded-2xl border shadow-lg">
        {/* Header: Booking confirmed + reservation code */}
        <FlexItem
          direction="col"
          align="center"
          gap="md"
          className="border-border-subtle bg-surface-raised border-b px-6 py-8"
        >
          <h2 className="text-ink text-3xl font-bold">Booking confirmed</h2>
          <FlexItem align="center" gap="sm">
            <code className="text-ink bg-surface-sunken rounded-lg px-4 py-2 font-mono text-xl tracking-wider">
              {booking.confirmationCode}
            </code>
            <Button
              size="icon"
              variant="ghost"
              onClick={handleCopyCode}
              aria-label="Copy confirmation code"
              className="no-print"
            >
              <Copy className="size-4" />
            </Button>
          </FlexItem>
        </FlexItem>

        {/* Trip block: two ends joined by a visual route */}
        <div className="px-6 py-8">
          <FlexItem gap="lg" align="start" className="relative">
            {/* Check-in (left) */}
            <FlexItem direction="col" gap="sm" className="flex-1">
              <div className="text-ink-muted text-xs font-semibold tracking-wide uppercase">
                Check-in
              </div>
              <div className="text-ink text-2xl font-bold">{checkIn.date}</div>
              <div className="text-ink-muted text-sm">{checkIn.weekday}</div>
              <div className="text-ink-muted text-sm">from 15:00</div>
            </FlexItem>

            {/* Route line with stay photo */}
            <FlexItem direction="col" align="center" gap="xs" className="shrink-0 px-4">
              <div className="border-border-subtle h-8 border-l-2 border-dashed" />
              <div className="relative size-16 overflow-hidden rounded-lg">
                <Image src={imageUrl} alt="" fill className="object-cover" sizes="64px" />
              </div>
              <div className="border-border-subtle h-8 border-l-2 border-dashed" />
            </FlexItem>

            {/* Check-out (right) */}
            <FlexItem direction="col" gap="sm" className="flex-1 text-right">
              <div className="text-ink-muted text-xs font-semibold tracking-wide uppercase">
                Check-out
              </div>
              <div className="text-ink text-2xl font-bold">{checkOut.date}</div>
              <div className="text-ink-muted text-sm">{checkOut.weekday}</div>
              <div className="text-ink-muted text-sm">until 11:00</div>
            </FlexItem>
          </FlexItem>

          {/* Stay details below the trip block */}
          <FlexItem direction="col" gap="xs" className="mt-6">
            {/*
              The stay's name is a LINK, and on paper that is the whole point. Every other
              anchor on this ticket is a control — "Back to stays", "Print" — and controls
              are `.no-print`, so without this one the print stylesheet's rule for printing
              a destination after each link would be machinery that never fires. This is
              also the only destination a reader holding the paper could actually want:
              the place they are going.
            */}
            <h3 className="text-xl font-semibold">
              <Link
                href={ROUTES.stay(booking.stay.slug)}
                className="text-ink hover:text-accent transition-colors"
              >
                {booking.stay.name}
              </Link>
            </h3>
            <p className="text-ink-muted text-sm">
              {booking.stay.city}, {booking.stay.country}
            </p>
          </FlexItem>
        </div>

        {/* Perforation divider */}
        <div className="border-border-subtle relative border-t border-dashed">
          <div className="bg-page absolute top-1/2 -left-3 size-6 -translate-y-1/2 rounded-full" />
          <div className="bg-page absolute top-1/2 -right-3 size-6 -translate-y-1/2 rounded-full" />
        </div>

        {/* Itemized price table */}
        <div className="px-6 py-8">
          <h4 className="text-ink mb-4 text-sm font-semibold tracking-wide uppercase">
            Price breakdown
          </h4>
          <FlexItem direction="col" gap="sm">
            <FlexItem justify="between">
              <span className="text-ink-muted text-sm">
                {nights} {nights === 1 ? 'night' : 'nights'} ×{' '}
                <MoneyText cents={booking.stay.nightlyPriceCents} />
              </span>
              <MoneyText cents={booking.subtotalCents} className="text-ink" />
            </FlexItem>
            <FlexItem justify="between">
              <span className="text-ink-muted text-sm">Cleaning fee</span>
              <MoneyText cents={booking.cleaningFeeCents} className="text-ink" />
            </FlexItem>
            <FlexItem justify="between">
              <span className="text-ink-muted text-sm">Taxes</span>
              <MoneyText cents={booking.taxesCents} className="text-ink" />
            </FlexItem>
            <div className="border-border my-2 border-t" />
            <FlexItem justify="between">
              <span className="text-ink text-base font-semibold">Total charged</span>
              <MoneyText cents={booking.totalCents} className="text-ink text-lg font-bold" />
            </FlexItem>
          </FlexItem>
        </div>

        {/* Footer strip */}
        <FlexItem
          direction="col"
          gap="md"
          className="border-border-subtle bg-surface-raised border-t px-6 py-6"
        >
          <FlexItem direction="col" gap="xs">
            <div className="text-ink-muted text-xs font-semibold tracking-wide uppercase">
              Guest
            </div>
            <div className="text-ink font-medium">{guestName}</div>
            <p className="text-ink-muted text-xs">
              Keep this confirmation for your records. Present the code at check-in.
            </p>
          </FlexItem>

          {/* CTAs */}
          <FlexItem gap="sm" wrap className="no-print">
            <Button asChild variant="secondary" className="flex-1">
              <Link href={ROUTES.stays}>Back to stays</Link>
            </Button>
            <Button
              variant="secondary"
              onClick={handlePrint}
              className="gap-2"
              aria-label="Print ticket"
            >
              <Printer className="size-4" />
              Print ticket
            </Button>
          </FlexItem>
        </FlexItem>
      </Card>
    </div>
  );
}
