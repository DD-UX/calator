import type { Metadata } from 'next';

import '~/features/confirmation/print.css';

import { ConfirmationContent } from '~/features/confirmation/components/ConfirmationContent.tsx';

interface PageProps {
  params: Promise<{ code: string }>;
}

/**
 * The bare subject, never `${code} · Călător`: the root layout's `'%s · Călător'` template
 * is applied to a child's string title, so spelling the brand out here would render it twice.
 *
 * Do NOT fetch the booking server-side just to build a title: this app is CSR by design
 * (AGENTS.md — all domain data crosses the wire through the SDK), and the code from the URL
 * is enough for a title.
 */
export const metadata: Metadata = {
  title: 'Booking confirmed',
  description: 'Your booking confirmation',
};

export default async function BookingConfirmationPage({ params }: PageProps) {
  const { code } = await params;

  return <ConfirmationContent code={code} />;
}
