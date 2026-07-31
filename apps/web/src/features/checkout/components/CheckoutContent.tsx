'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import type { IsoDateType } from '@calator/schemas/date-range';
import type { StayModel } from '@calator/schemas/stay';
import { CreateBookingFieldsSchema } from '@calator/schemas/booking';
import { computeBookingPrice } from '@calator/schemas/money';
import { createBooking } from '@calator/sdk/bookings';
import { ApiError } from '@calator/sdk/errors';
import { getStayDetail } from '@calator/sdk/stays';
import { Button } from '@calator/ui/components/Button';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { Input } from '@calator/ui/components/Input';
import { useDelayedFlag } from '@calator/ui/hooks/useDelayedFlag';

import { ERROR_MESSAGE_BY_STATUS, StateError } from '~/features/common/components/StateError.tsx';
import { ROUTES } from '~/features/common/constants/routes.constants.ts';
import { useCurrentUser } from '~/features/common/context/CurrentUser.context.tsx';
import { useAsyncResource } from '~/features/common/hooks/useAsyncResource.ts';
import { useInitialLoad } from '~/features/common/hooks/useInitialLoad.ts';

import type { CheckoutSubmitStateType } from '../constants/submit-state.constants.ts';
import { CHECKOUT_SUBMIT_STATE } from '../constants/submit-state.constants.ts';
import { isDeclineCard } from '../helpers/payment.helpers.ts';
import { CheckoutErrorNotice } from './CheckoutErrorNotice.tsx';
import { CheckoutPaymentFields } from './CheckoutPaymentFields.tsx';
import { CheckoutSkeleton } from './CheckoutSkeleton.tsx';
import { CheckoutSummary } from './CheckoutSummary.tsx';

/**
 * Checkout — guest details, mock payment, and the two failures worth designing for.
 *
 * THE FORM HOLDS ONLY WHAT A PERSON TYPES. The stay, the dates and the party size are not
 * fields: the page has already parsed them out of the URL and refused to render without
 * them, so putting them back in the form would mean validating twice, and any complaint
 * the second validation raised would land on a control nobody can see or correct. They
 * arrive as props and are read at submit.
 *
 * The two fields that DO cross the wire are picked off `CreateBookingFieldsSchema` — the
 * same declaration the route handler parses — so the sentence a traveller reads when a
 * name is too short is the sentence the server would have produced.
 *
 * NOTHING ABOUT MONEY IS SENT. `CreateBookingInputSchema` has no price fields at all; the
 * server recomputes the charged total from the stay it looks up. The breakdown here is a
 * display estimate and is labelled as one.
 */

const CheckoutFormSchema = CreateBookingFieldsSchema.pick({
  guestName: true,
  guestEmail: true,
}).extend({
  // Local-only, and deliberately loose. The card never leaves the browser — the API takes
  // `{ mock: true }` and nothing else — so Luhn checks and expiry parsing would be
  // ceremony around a value with no consumer. "Filled in" is the whole requirement.
  cardNumber: z.string().trim().min(1, 'Please enter a card number.'),
  cardExpiry: z.string().trim().min(1, 'Please enter the expiry date.'),
  cardCvc: z.string().trim().min(1, 'Please enter the CVC.'),
});

type CheckoutFormType = z.infer<typeof CheckoutFormSchema>;

export interface CheckoutContentProps {
  slug: StayModel['slug'];
  checkIn: IsoDateType;
  checkOut: IsoDateType;
  guests: number;
}

export function CheckoutContent({ slug, checkIn, checkOut, guests }: CheckoutContentProps) {
  const router = useRouter();
  const { user } = useCurrentUser();

  const stayResource = useAsyncResource((signal) => getStayDetail(slug, signal));

  useInitialLoad(stayResource.load, [slug]);

  const [submitState, setSubmitState] = useState<CheckoutSubmitStateType>(
    CHECKOUT_SUBMIT_STATE.idle,
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormType>({
    resolver: zodResolver(CheckoutFormSchema),
    defaultValues: {
      guestName: user?.name ?? '',
      guestEmail: user?.email ?? '',
      cardNumber: '',
      cardExpiry: '',
      cardCvc: '',
    },
  });

  const showSpinner = useDelayedFlag(isSubmitting);

  const stay = stayResource.data;

  async function onSubmit(form: CheckoutFormType) {
    if (!stay) return;

    setSubmitState(CHECKOUT_SUBMIT_STATE.idle);

    // The decline is decided here and never reaches the network, because the request body
    // carries no card to decline. A real integration would get this answer from the
    // gateway; this is the mock standing exactly where that answer would arrive.
    if (isDeclineCard(form.cardNumber)) {
      setSubmitState(CHECKOUT_SUBMIT_STATE.declined);
      return;
    }

    try {
      const booking = await createBooking({
        stayId: stay.id,
        checkIn,
        checkOut,
        guests,
        guestName: form.guestName,
        guestEmail: form.guestEmail,
        payment: { mock: true },
      });

      router.push(ROUTES.confirmation(booking.confirmationCode));
    } catch (caught) {
      // 409 is the one failure that is about the world rather than the request: the dates
      // went while this page was open. It gets its own state because its way out is a
      // different screen, not a corrected field.
      const isConflict = caught instanceof ApiError && caught.status === 409;

      setSubmitState(isConflict ? CHECKOUT_SUBMIT_STATE.conflict : CHECKOUT_SUBMIT_STATE.failed);
    }
  }

  if (stayResource.isFirstLoad) {
    return <CheckoutSkeleton />;
  }

  if (stayResource.error || !stay) {
    return (
      <div className="container mx-auto px-4 py-8">
        <StateError
          error={stayResource.error}
          onRetry={stayResource.load}
          title="Checkout could not load this stay"
        />
      </div>
    );
  }

  // The same function the server uses. Reimplementing the arithmetic to show a number
  // "just for display" is how a displayed total and a charged total start disagreeing.
  const priceBreakdown = computeBookingPrice({
    nightlyPriceCents: stay.nightlyPriceCents,
    cleaningFeeCents: stay.cleaningFeeCents,
    checkIn,
    checkOut,
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="container mx-auto px-4 py-8">
      <FlexItem direction="col" gap="lg" className="lg:flex-row lg:items-start">
        <FlexItem direction="col" gap="md" className="lg:flex-1">
          <h2 className="text-ink text-2xl font-semibold">Complete your booking</h2>

          <FlexItem direction="col" gap="md" className="border-border-subtle rounded-xl border p-6">
            <h3 className="text-ink text-lg font-semibold">Guest details</h3>
            <Input
              label="Full name"
              {...register('guestName')}
              disabled={isSubmitting}
              autoComplete="name"
              {...(errors.guestName?.message && { error: errors.guestName.message })}
            />
            <Input
              label="Email address"
              type="email"
              {...register('guestEmail')}
              disabled={isSubmitting}
              autoComplete="email"
              {...(errors.guestEmail?.message && { error: errors.guestEmail.message })}
            />
          </FlexItem>

          <CheckoutPaymentFields register={register} errors={errors} disabled={isSubmitting} />

          <Button type="submit" disabled={isSubmitting} loading={showSpinner} size="lg">
            Complete booking
          </Button>

          {submitState === CHECKOUT_SUBMIT_STATE.declined && (
            <CheckoutErrorNotice title="Payment declined">
              That card was declined. Try a different one — the form is still filled in.
            </CheckoutErrorNotice>
          )}

          {submitState === CHECKOUT_SUBMIT_STATE.conflict && (
            <CheckoutErrorNotice
              title="Dates no longer available"
              action={
                <Button asChild variant="secondary" size="sm" className="mt-2 self-start">
                  <Link href={ROUTES.stay(slug)}>Back to the calendar</Link>
                </Button>
              }
            >
              {/* The wording is owned by `StateError`'s lookup so this page and every other
                  409 in the app say the same thing. */}
              {ERROR_MESSAGE_BY_STATUS[409]}
            </CheckoutErrorNotice>
          )}

          {submitState === CHECKOUT_SUBMIT_STATE.failed && (
            <CheckoutErrorNotice title="Booking failed">
              We could not complete the booking. Nothing was charged — try again.
            </CheckoutErrorNotice>
          )}
        </FlexItem>

        <div className="lg:w-96">
          <CheckoutSummary
            stay={stay}
            checkIn={checkIn}
            checkOut={checkOut}
            guests={guests}
            priceBreakdown={priceBreakdown}
          />
        </div>
      </FlexItem>
    </form>
  );
}
