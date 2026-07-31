'use client';

import { CalendarDays } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

import type { AvailabilityResponseType } from '@calator/schemas/api';
import type { StayDetailModel } from '@calator/schemas/stay';
import { addDays, todayIso } from '@calator/schemas/date-range';
import { computeBookingPrice } from '@calator/schemas/money';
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

import type { AsyncResourceType } from '~/features/common/types/async-resource.types.ts';
import type { TripRangeType } from '~/features/stay-details/types/trip.types.ts';
import { MoneyText } from '~/features/common/components/MoneyText.tsx';
import { ROUTES } from '~/features/common/constants/routes.constants.ts';
import { toLocalDate } from '~/features/common/helpers/date.helpers.ts';
import { readTripParams, withTripParams } from '~/features/common/helpers/search-params.helpers.ts';

import { StayDetailsBookingFields } from './StayDetailsBookingFields.tsx';

/**
 * Booking panel — the trip a visitor is assembling, and the way out to checkout.
 *
 * TWO MOUNTS, ONE STATE. Above `lg` the fields sit in a sticky side panel; below it they
 * live in a sheet the bottom bar opens. Both render `StayDetailsBookingFields`, and the
 * trip itself is held here so the bar can print a total the sheet agrees with.
 *
 * THE PHONE HAS A LIVE PRIMARY ACTION, NEVER A DEAD ONE. With no dates chosen there is
 * nothing to reserve, so the bar offers "Choose dates" instead of a Reserve button that
 * cannot be pressed. A disabled control as the only affordance on a screen is a dead end
 * dressed as a feature — and it was literally that here until this was written: the
 * calendar was desktop-only, so on a phone Reserve could never become enabled.
 *
 * PRICE COMES FROM `computeBookingPrice`, NOT FROM ARITHMETIC HERE. That function is
 * documented as the only place a total is computed, and it is what the route handler,
 * checkout and the seed all call. This panel used to do its own sum and taxed the
 * subtotal ALONE, while the server taxes subtotal + cleaning fee — so the estimate here
 * was quietly lower than the figure checkout showed for the very same trip.
 *
 * Ranges are HALF-OPEN `[checkIn, checkOut)` — the checkout day is the day you leave,
 * not a booked night. The client total is DISPLAY ONLY (AGENTS.md); the server recomputes
 * it, so the copy never implies it is final.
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

  const tripParams = useMemo(() => {
    const urlParams = new URLSearchParams(
      Object.entries(searchParams)
        .filter(([, value]) => typeof value === 'string')
        .map(([key, value]) => [key, value as string]),
    );

    return readTripParams(urlParams);
  }, [searchParams]);

  const [checkIn, setCheckIn] = useState<string | undefined>(tripParams.checkIn);
  const [checkOut, setCheckOut] = useState<string | undefined>(tripParams.checkOut);
  const [guests, setGuests] = useState<number>(
    tripParams.guests ? parseInt(tripParams.guests, 10) : 1,
  );
  const [datesOpen, setDatesOpen] = useState(false);

  // `null` rather than a zero-night breakdown: "no trip yet" and "a trip costing nothing"
  // are different states, and only one of them should print a price table.
  const price = useMemo(
    () =>
      checkIn && checkOut
        ? computeBookingPrice({ nightlyPriceCents, cleaningFeeCents, checkIn, checkOut })
        : null,
    [checkIn, checkOut, nightlyPriceCents, cleaningFeeCents],
  );

  const checkoutHref = useMemo(() => {
    const trip: Record<string, string> = { guests: guests.toString() };
    if (checkIn) trip.checkIn = checkIn;
    if (checkOut) trip.checkOut = checkOut;

    return withTripParams(ROUTES.checkout(slug), trip);
  }, [slug, checkIn, checkOut, guests]);

  const canBook = Boolean(price && price.nights > 0 && guests > 0 && guests <= maxGuests);

  // Every date handed to the picker goes through `toLocalDate`, never `new Date(iso)`.
  // The picker compares against local-midnight days, and `new Date('2026-07-31')` is UTC
  // midnight — which in Montevideo is the 30th at 21:00. Built that way, this calendar
  // disabled TODAY, offered YESTERDAY, and shifted every blocked range a day early for
  // the entire western hemisphere.
  const disabledDates = useMemo(() => {
    const pastDates = { before: toLocalDate(todayIso()) };
    if (!availability) return [pastDates];

    return [
      pastDates,
      ...availability.blocked.map((range) => ({
        from: toLocalDate(range.start),
        // Half-open on the wire, inclusive in react-day-picker: the end date is the day
        // the previous guest leaves, which is a day this visitor may arrive.
        to: toLocalDate(addDays(range.end, -1)),
      })),
    ];
  }, [availability]);

  function handleRangeChange({ checkIn: from, checkOut: to }: TripRangeType) {
    setCheckIn(from);
    setCheckOut(to);
  }

  const fields = (
    <StayDetailsBookingFields
      nightlyPriceCents={nightlyPriceCents}
      cleaningFeeCents={cleaningFeeCents}
      maxGuests={maxGuests}
      checkIn={checkIn}
      checkOut={checkOut}
      guests={guests}
      disabledDates={disabledDates}
      price={price}
      onRangeChange={handleRangeChange}
      onGuestsChange={setGuests}
    />
  );

  return (
    <>
      {/* Desktop: the fields are always on screen, beside the content. */}
      <div className="bg-surface border-border-subtle sticky top-4 hidden h-fit rounded-xl border p-6 shadow-lg lg:block">
        <FlexItem direction="col" gap="lg">
          <MoneyText
            cents={nightlyPriceCents}
            per="night"
            className="text-ink text-2xl font-bold"
          />
          {fields}
          {/*
           * A real `<button disabled>` when there is nowhere to go, not a link wearing a
           * `disabled` attribute. `disabled` is not valid on an anchor: the browser
           * ignores it, so the control looked dead, stayed focusable, and still navigated
           * — to `#`, which silently scrolled the page to the top.
           */}
          {canBook ? (
            <Button asChild>
              <Link href={checkoutHref}>Reserve</Link>
            </Button>
          ) : (
            <Button disabled>Reserve</Button>
          )}
        </FlexItem>
      </div>

      {/* Mobile: a bar that is always visible, and the same fields one tap away. */}
      <div className="bg-surface border-border-subtle fixed inset-x-0 bottom-0 z-40 border-t p-4 shadow-2xl lg:hidden">
        <FlexItem justify="between" align="center" gap="md">
          <div>
            <MoneyText
              cents={nightlyPriceCents}
              per="night"
              className="text-ink text-lg font-bold"
            />
            {price && (
              <p className="text-ink-muted text-sm">
                <MoneyText cents={price.totalCents} /> total
              </p>
            )}
          </div>

          <FlexItem align="center" gap="sm">
            <Sheet open={datesOpen} onOpenChange={setDatesOpen}>
              <SheetTrigger asChild>
                <Button variant="secondary" size={canBook ? 'md' : 'lg'}>
                  <CalendarDays className="h-4 w-4" />
                  {canBook ? 'Dates' : 'Choose dates'}
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" className="max-h-[90dvh]">
                <SheetHeader>
                  <SheetTitle>Your trip</SheetTitle>
                  <SheetClose aria-label="Close dates" />
                </SheetHeader>
                <div className="p-6">{fields}</div>
                <SheetFooter>
                  {/*
                   * "Done" and not "Apply": the fields write straight through to the
                   * panel's state, so the trip is already chosen by the time this is
                   * pressed. Calling it Apply would promise a commit that already
                   * happened, and leave a visitor wondering what an un-applied tap lost.
                   */}
                  <Button onClick={() => setDatesOpen(false)}>Done</Button>
                </SheetFooter>
              </SheetContent>
            </Sheet>

            {canBook && (
              <Button asChild size="lg">
                <Link href={checkoutHref}>Reserve</Link>
              </Button>
            )}
          </FlexItem>
        </FlexItem>
      </div>
    </>
  );
}
