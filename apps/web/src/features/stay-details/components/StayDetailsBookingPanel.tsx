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
import { useMediaQuery } from '@calator/ui/hooks/useMediaQuery';

import type { TripParamsType } from '~/features/common/helpers/search-params.helpers.ts';
import type { AsyncResourceType } from '~/features/common/types/async-resource.types.ts';
import type { TripRangeType } from '~/features/stay-details/types/trip.types.ts';
import { MoneyText } from '~/features/common/components/MoneyText.tsx';
import { ROUTES } from '~/features/common/constants/routes.constants.ts';
import { toLocalDate } from '~/features/common/helpers/date.helpers.ts';
import {
  mergeTripParams,
  readTripParams,
  toTripParams,
  withTripParams,
} from '~/features/common/helpers/search-params.helpers.ts';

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

/**
 * Two months need two grids of ~252px plus the gap between them — about 570px with the
 * sheet's own padding. `sm` is the first Tailwind breakpoint clear of that, and matching a
 * named breakpoint rather than inventing a number keeps this in step with the Calendar's
 * own `sm:flex-row`, which is what puts the second month BESIDE the first rather than under
 * it. Below this, one month: a second grid would either overflow or wrap into a tall column
 * that pushes the guest field and the total off a short screen.
 */
const TWO_MONTHS_FIT = '(min-width: 640px)';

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

  const sheetMonths = useMediaQuery(TWO_MONTHS_FIT) ? 2 : 1;

  // `null` rather than a zero-night breakdown: "no trip yet" and "a trip costing nothing"
  // are different states, and only one of them should print a price table.
  const price = useMemo(
    () =>
      checkIn && checkOut
        ? computeBookingPrice({ nightlyPriceCents, cleaningFeeCents, checkIn, checkOut })
        : null,
    [checkIn, checkOut, nightlyPriceCents, cleaningFeeCents],
  );

  const checkoutHref = useMemo(
    () => withTripParams(ROUTES.checkout(slug), toTripParams(checkIn, checkOut, guests)),
    [slug, checkIn, checkOut, guests],
  );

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

  /*
   * The URL is written at the moment the trip changes, not watched into place by an effect.
   * The change and the write are one event; an effect would turn them into two and make the
   * address bar a thing that eventually catches up.
   *
   * `window.history.replaceState` and NOT `router.push`/`replace`: Next patches the native
   * history API into its own router, so `usePathname`/`useSearchParams` stay in step while
   * the server component is left alone. `router.replace` would fetch the RSC payload again
   * on every calendar click — a network request per tap to change nothing the server owns.
   * `replace` and not `push` because assembling a trip is editing this page, not visiting
   * six of them; picking a range alone fires twice, and the back button should leave the
   * stay rather than rewind the traveller through their own second thoughts.
   */
  function syncTripToUrl(trip: TripParamsType) {
    const query = mergeTripParams(window.location.search, trip);

    window.history.replaceState(null, '', query ? `?${query}` : window.location.pathname);
  }

  function handleRangeChange({ checkIn: from, checkOut: to }: TripRangeType) {
    setCheckIn(from);
    setCheckOut(to);
    syncTripToUrl(toTripParams(from, to, guests));
  }

  function handleGuestsChange(next: number) {
    setGuests(next);
    syncTripToUrl(toTripParams(checkIn, checkOut, next));
  }

  /*
   * A function rather than one shared element, because the two mounts now differ in
   * exactly one prop. The side panel is a third of a column and takes one month at any
   * window size; the sheet is the full window and takes two the moment the window is wide
   * enough. Everything else about them — the state they write to, the price they print —
   * stays identical, which is the whole point of the component being shared.
   */
  function renderFields(numberOfMonths: number) {
    return (
      <StayDetailsBookingFields
        nightlyPriceCents={nightlyPriceCents}
        cleaningFeeCents={cleaningFeeCents}
        maxGuests={maxGuests}
        checkIn={checkIn}
        checkOut={checkOut}
        guests={guests}
        disabledDates={disabledDates}
        price={price}
        numberOfMonths={numberOfMonths}
        onRangeChange={handleRangeChange}
        onGuestsChange={handleGuestsChange}
      />
    );
  }

  return (
    <>
      {/*
       * Desktop: the fields are always on screen, beside the content.
       *
       * The offset clears the app header rather than guessing at it. Both elements stick to
       * the top of the same viewport, and the header wins on z-index — so `top-4` did not
       * put the panel 16px from the top, it put the top 49px of the panel (its price, the
       * first thing a traveller looks for) permanently underneath the header. The height is
       * published once as `--app-header-height` in `globals.css` and read by both sides;
       * `+1rem` is the breathing room the panel was always asking for.
       */}
      <div className="bg-surface border-border-subtle sticky top-[calc(var(--app-header-height)+1rem)] hidden h-fit rounded-xl border p-6 shadow-lg lg:block">
        <FlexItem direction="col" gap="lg">
          <MoneyText
            cents={nightlyPriceCents}
            per="night"
            className="text-ink text-2xl font-bold"
          />
          {renderFields(1)}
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
                {/*
                 * Centered and capped, because the sheet is as wide as the window and the
                 * controls inside it are not. Left to fill, a 252px calendar sat against
                 * the left edge of a 1000px panel and the guest field and price table
                 * stretched the entire way across — a form line long enough to lose your
                 * place in, next to an acre of empty surface. `max-w-2xl` is comfortably
                 * wider than two months side by side, so the cap never fights the calendar
                 * for room; it just stops the rest of the column from sprawling.
                 */}
                <div className="mx-auto w-full max-w-2xl p-6">{renderFields(sheetMonths)}</div>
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
