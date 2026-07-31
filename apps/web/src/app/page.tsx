import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { ROUTES } from '~/features/common/constants/routes.constants.ts';
import { CurrentUserProvider } from '~/features/common/context/CurrentUser.context.tsx';
import { WelcomeMain } from '~/features/welcome/components/WelcomeMain.tsx';
import { hasSession } from '~/server/identity.helpers.ts';

export const metadata: Metadata = {
  /**
   * The brand is spelled out, because the template does NOT reach this page.
   *
   * `title.template` applies to CHILD segments of the layout that declares it, and `/` is
   * not a child of the root — `app/page.tsx` and `app/layout.tsx` are the same segment.
   * So the bare `'Welcome'` this used to carry shipped verbatim: the one screen whose
   * entire job is to introduce the brand was the one tab in the app that never said it.
   * Every other route is a real child and does get `'%s · Călător'`.
   *
   * Not simply omitted in favour of the layout's `default` (the full tagline): a tab that
   * says what this screen IS reads better in a history list, and the gate is a screen, not
   * the site.
   */
  title: 'Welcome · Călător',
  description: 'Your travel companion for demo bookings',
};

/**
 * The welcome gate at `/` — entry to Călător.
 *
 * Server component that checks for the session cookie. If it is already there, redirects
 * to the search page — someone who has entered should never see the gate again. If absent,
 * mounts `CurrentUserProvider` and renders the gate, which fetches the demo account so it
 * can show whose name is on the button.
 *
 * No app chrome: this page lives outside the `(app)` route group, so it has no header.
 * The gate is the entire screen.
 */
export default async function HomePage() {
  if (await hasSession()) {
    redirect(ROUTES.stays);
  }

  return (
    <CurrentUserProvider>
      <WelcomeMain />
    </CurrentUserProvider>
  );
}
