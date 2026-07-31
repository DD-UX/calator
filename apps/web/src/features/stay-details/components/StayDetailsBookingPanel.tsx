'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

import type { AvailabilityResponseType } from '@calator/schemas/api';
import type { StayDetailModel } from '@calator/schemas/stay';
import { TAX_RATE } from '@calator/schemas/constants';
import { addDays, nightsBetween, todayIso } from '@calator/schemas/date-range';
import { Button } from '@calator/ui/components/Button';
import { Calendar } from '@calator/ui/components/Calendar';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { Input } from '@calator/ui/components/Input';

import type { AsyncResourceType } from '~/features/common/types/async-resource.types.ts';
import { MoneyText } from '~/features/common/components/MoneyText.tsx';
import { ROUTES } from '~/features/common/constants/routes.constants.ts';
import { toIsoDate } from '~/features/common/helpers/date.helpers.ts';
import { readTripParams, withTripParams } from '~/features/common/helpers/search-params.helpers.ts';

/**
 * Booking panel — date range + guests, live price breakdown, CTA to checkout.
 *
 * Calendar shows blocked ranges from getAvailability. Ranges are HALF-OPEN
 * `[checkIn, checkOut)` — the checkout day is the day you leave, NOT a booked night.
 *
 * Price breakdown (nightly × nights + cleaning + tax = total) with MoneyText. THE
 * CLIENT TOTAL IS DISPLAY ONLY (AGENTS.md) — the server recomputes it, so the UI says
 * nothing that implies it is final.
 *
 * Prefilled from search URL via readTripParams. CTA navigates to checkout with trip
 * params attached via withTripParams, so the booking panel → checkout continuity is
 * app-wide property, not six components each remembering.
 *
 * Sticky bottom bar on mobile.
 */

export interface StayDetailsBookingPanelProps {
  stay: StayDetailModel;
  availabilityResource: AsyncResourceType<AvailabilityResponseType>;
  searchParams: Record<string, string | string[] | undefined>;
}

export function StayDetailsBookingPanel({
  stay,
  availabilityResource,
  searchParams,
}: StayDetailsBookingPanelProps) {
  const { nightlyPriceCents, cleaningFeeCents, maxGuests, slug } = stay;
  const { data: availability } = availabilityResource;

  // Prefill from search URL
  const urlParams = new URLSearchParams(
    Object.entries(searchParams)
      .filter(([, value]) => typeof value === 'string')
      .map(([key, value]) => [key, value as string]),
  );
  const tripParams = readTripParams(urlParams);

  const [checkIn, setCheckIn] = useState<string | undefined>(tripParams.checkIn);
  const [checkOut, setCheckOut] = useState<string | undefined>(tripParams.checkOut);
  const [guests, setGuests] = useState<number>(
    tripParams.guests ? parseInt(tripParams.guests, 10) : 1,
  );

  // Compute nights and total
  const nights = useMemo(() => {
    if (!checkIn || !checkOut) return 0;
    return nightsBetween(checkIn, checkOut);
  }, [checkIn, checkOut]);

  const subtotal = useMemo(() => nights * nightlyPriceCents, [nights, nightlyPriceCents]);
  const taxAmount = useMemo(() => Math.round(subtotal * TAX_RATE), [subtotal]);
  const total = useMemo(
    () => subtotal + cleaningFeeCents + taxAmount,
    [subtotal, cleaningFeeCents, taxAmount],
  );

  // Build checkout URL with trip params
  const checkoutHref = useMemo(() => {
    const trip: Record<string, string> = {};
    if (checkIn) trip.checkIn = checkIn;
    if (checkOut) trip.checkOut = checkOut;
    trip.guests = guests.toString();
    return withTripParams(ROUTES.checkout(slug), trip);
  }, [slug, checkIn, checkOut, guests]);

  const canBook = checkIn && checkOut && nights > 0 && guests > 0 && guests <= maxGuests;

  // Disabled dates: blocked ranges + past dates
  const disabledDates = useMemo(() => {
    const today = todayIso();
    const pastDates = { before: new Date(today) };

    if (!availability) return [pastDates];

    const blockedRanges = availability.blocked.map((range) => ({
      from: new Date(range.start),
      to: new Date(addDays(range.end, -1)), // react-day-picker uses inclusive end
    }));

    return [pastDates, ...blockedRanges];
  }, [availability]);

  return (
    <>
      {/* Desktop sticky panel */}
      <div className="bg-surface border-border-subtle sticky top-4 hidden h-fit rounded-xl border p-6 shadow-lg lg:block">
        <FlexItem direction="col" gap="lg">
          {/* Price per night */}
          <div>
            <MoneyText
              cents={nightlyPriceCents}
              per="night"
              className="text-ink text-2xl font-bold"
            />
          </div>

          {/* Calendar */}
          <div>
            <Calendar
              mode="range"
              selected={
                checkIn && checkOut
                  ? { from: new Date(checkIn), to: new Date(checkOut) }
                  : undefined
              }
              onSelect={(range) => {
                if (range?.from) {
                  setCheckIn(toIsoDate(range.from));
                  setCheckOut(range.to ? toIsoDate(range.to) : undefined);
                } else {
                  setCheckIn(undefined);
                  setCheckOut(undefined);
                }
              }}
              disabled={disabledDates}
              numberOfMonths={1}
            />
            {checkIn && checkOut && (
              <p className="text-ink-muted mt-2 text-center text-sm">
                {nights} {nights === 1 ? 'night' : 'nights'}
              </p>
            )}
          </div>

          {/* Guests */}
          <Input
            type="number"
            label="Guests"
            value={guests}
            onChange={(e) => setGuests(parseInt(e.target.value, 10) || 1)}
            min={1}
            max={maxGuests}
            hint={`Max ${maxGuests} ${maxGuests === 1 ? 'guest' : 'guests'}`}
          />

          {/* Price breakdown */}
          {nights > 0 && (
            <FlexItem direction="col" gap="sm" className="border-border-subtle border-t pt-4">
              <FlexItem justify="between">
                <span className="text-ink-muted text-sm">
                  <MoneyText cents={nightlyPriceCents} /> × {nights}{' '}
                  {nights === 1 ? 'night' : 'nights'}
                </span>
                <MoneyText cents={subtotal} className="text-ink text-sm" />
              </FlexItem>
              <FlexItem justify="between">
                <span className="text-ink-muted text-sm">Cleaning fee</span>
                <MoneyText cents={cleaningFeeCents} className="text-ink text-sm" />
              </FlexItem>
              <FlexItem justify="between">
                <span className="text-ink-muted text-sm">Tax ({(TAX_RATE * 100).toFixed(0)}%)</span>
                <MoneyText cents={taxAmount} className="text-ink text-sm" />
              </FlexItem>
              <FlexItem justify="between" className="border-border-subtle border-t pt-2">
                <span className="text-ink font-semibold">Total</span>
                <MoneyText cents={total} className="text-ink font-bold" />
              </FlexItem>
              <p className="text-ink-muted text-xs">
                This is an estimate. The final total will be confirmed at checkout.
              </p>
            </FlexItem>
          )}

          {/* Book button */}
          <Button asChild disabled={!canBook}>
            <Link href={canBook ? checkoutHref : '#'}>Reserve</Link>
          </Button>
        </FlexItem>
      </div>

      {/* Mobile sticky bottom bar */}
      <div className="bg-surface border-border-subtle fixed inset-x-0 bottom-0 z-40 border-t p-4 shadow-2xl lg:hidden">
        <FlexItem justify="between" align="center" gap="md">
          <div>
            <MoneyText
              cents={nightlyPriceCents}
              per="night"
              className="text-ink text-lg font-bold"
            />
            {nights > 0 && (
              <p className="text-ink-muted text-sm">
                <MoneyText cents={total} /> total
              </p>
            )}
          </div>
          <Button asChild disabled={!canBook} size="lg">
            <Link href={canBook ? checkoutHref : '#'}>Reserve</Link>
          </Button>
        </FlexItem>
      </div>
    </>
  );
}
