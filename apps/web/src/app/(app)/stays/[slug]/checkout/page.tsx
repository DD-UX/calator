import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { StaysQuerySchema } from '@calator/schemas/api';

import { CheckoutContent } from '~/features/checkout/components/CheckoutContent.tsx';
import { ROUTES } from '~/features/common/constants/routes.constants.ts';

/**
 * Checkout page — `/stays/[slug]/checkout`.
 *
 * Requires `checkIn`, `checkOut` and `guests` as search params (carried forward from the
 * booking panel via `withTripParams`). Missing params redirect to the stay details page,
 * where the traveller can choose them.
 */

export const metadata: Metadata = {
  title: 'Checkout',
};

interface CheckoutPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CheckoutPage({ params, searchParams }: CheckoutPageProps) {
  const { slug } = await params;
  const search = await searchParams;

  // Parse the trip params with the same schema the API uses. If any are missing or invalid,
  // redirect to the stay details page — checkout without dates/guests chosen is a dead end.
  const parsed = StaysQuerySchema.safeParse({
    checkIn: search.checkIn,
    checkOut: search.checkOut,
    guests: search.guests,
  });

  if (!parsed.success || !parsed.data.checkIn || !parsed.data.checkOut || !parsed.data.guests) {
    redirect(ROUTES.stay(slug));
  }

  const { checkIn, checkOut, guests } = parsed.data;

  return <CheckoutContent slug={slug} checkIn={checkIn} checkOut={checkOut} guests={guests} />;
}
