import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { ROUTES } from '~/features/common/constants/routes.constants.ts';
import { CurrentUserProvider } from '~/features/common/context/CurrentUser.context.tsx';
import { WelcomeMain } from '~/features/welcome/components/WelcomeMain.tsx';
import { hasSession } from '~/server/identity.helpers.ts';

export const metadata: Metadata = {
  // The bare subject — the root layout's `'%s · Călător'` template adds the brand, and
  // spelling it out here would render it twice.
  title: 'Welcome',
  description: 'Your travel companion for demo bookings',
};

/**
 * The welcome gate at `/` — entry to Călător.
 *
 * Server component that checks for the session cookie. If it is already there, redirects
 * to the search page — someone who has entered should never see the gate again. If absent,
 * mounts `CurrentUserProvider` with `hasSession={false}` and renders the gate.
 *
 * No app chrome: this page lives outside the `(app)` route group, so it has no header.
 * The gate is the entire screen.
 */
export default async function HomePage() {
  if (await hasSession()) {
    redirect(ROUTES.stays);
  }

  return (
    <CurrentUserProvider hasSession={false}>
      <WelcomeMain />
    </CurrentUserProvider>
  );
}
