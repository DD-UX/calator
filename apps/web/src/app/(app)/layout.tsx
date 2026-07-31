import type { PropsWithChildren } from 'react';
import { redirect } from 'next/navigation';

import { AppHeader } from '~/features/common/components/AppHeader.tsx';
import { ROUTES } from '~/features/common/constants/routes.constants.ts';
import { CurrentUserProvider } from '~/features/common/context/CurrentUser.context.tsx';
import { FavoritesProvider } from '~/features/common/context/Favorites.context.tsx';
import { hasSession } from '~/server/identity.helpers.ts';

/**
 * The shell every screen behind the gate wears: header, identity, favourites.
 *
 * A ROUTE GROUP AND NOT A NESTED PATH. `(app)` adds nothing to any URL — `/stays` stays
 * `/stays` — but it gives the gate and the app two different layouts. Without it the
 * welcome screen would inherit the header it is supposed to be the alternative to, and
 * every page would have to opt out of chrome it never wanted.
 *
 * The redirect is the gate's enforcement. It reads cookie presence, which is request
 * state and cheap; it does NOT look the user up, because that is domain data and belongs
 * on the SDK's side of the wire (AGENTS.md, "CSR by design"). So this file has no
 * database import and never will.
 *
 * Providers are here rather than in the root layout for the same reason the group exists:
 * `FavoritesProvider` fetches on mount, and mounting it around the welcome screen would
 * fire a favourites request at somebody who has not entered yet.
 */
export default async function AppLayout({ children }: PropsWithChildren) {
  if (!(await hasSession())) redirect(ROUTES.welcome);

  return (
    <CurrentUserProvider hasSession>
      <FavoritesProvider>
        <div className="bg-surface-page flex min-h-dvh flex-col">
          <AppHeader />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
            {children}
          </main>
        </div>
      </FavoritesProvider>
    </CurrentUserProvider>
  );
}
