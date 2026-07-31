'use client';

import { notFound } from 'next/navigation';

import type { BookingWithStayModel, ConfirmationCodeType } from '@calator/schemas/booking';
import { getBooking } from '@calator/sdk/bookings';
import { ApiError } from '@calator/sdk/errors';

import { StateError } from '~/features/common/components/StateError.tsx';
import { useAsyncResource } from '~/features/common/hooks/useAsyncResource.ts';
import { useInitialLoad } from '~/features/common/hooks/useInitialLoad.ts';

import { ConfirmationDetails } from './ConfirmationDetails.tsx';
import { ConfirmationSkeleton } from './ConfirmationSkeleton.tsx';

/**
 * The booking confirmation page content. Deliberately a client component, not RSC: all
 * domain data crosses the wire through the SDK hitting `/api/*` (AGENTS.md, CSR by design).
 * The page itself is the thin shell; this is where the fetch orchestration lives.
 *
 * The page rebuilds everything from the confirmation code alone, so a refresh, a bookmark,
 * or the link pasted into a chat all show the same booking. Nothing may be passed through
 * router state, `sessionStorage`, or a context that a hard reload would empty. This
 * constraint is what makes the link shareable — and it is the reason the code is the only
 * parameter this component accepts.
 */

export interface ConfirmationContentProps {
  code: ConfirmationCodeType;
}

export function ConfirmationContent({ code }: ConfirmationContentProps) {
  const bookingResource = useAsyncResource<BookingWithStayModel>((signal) =>
    getBooking(code, signal),
  );

  // Initial load: fetch the booking by confirmation code
  useInitialLoad(bookingResource.load, [code]);

  // 404 → app's not-found rather than a generic error. A booking that does not exist is a
  // missing page, not a broken one. Every other status is an error box with retry.
  if (bookingResource.error instanceof ApiError && bookingResource.error.status === 404) {
    notFound();
  }

  // First load skeleton
  if (bookingResource.isFirstLoad) {
    return <ConfirmationSkeleton />;
  }

  // Error state (non-404). `error` is passed straight through, including when it is null
  // and the data simply never arrived: `StateError` takes `unknown` and `messageForError`
  // already falls through to a generic sentence, so manufacturing an `Error` here would
  // allocate one on every render to say exactly what the fallback says for free.
  if (bookingResource.error || !bookingResource.data) {
    return (
      <div className="container mx-auto px-4 py-8">
        <StateError
          error={bookingResource.error}
          onRetry={bookingResource.load}
          title="Booking confirmation did not load"
        />
      </div>
    );
  }

  return <ConfirmationDetails booking={bookingResource.data} />;
}
