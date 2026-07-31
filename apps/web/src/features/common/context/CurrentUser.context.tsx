'use client';

import type { PropsWithChildren } from 'react';
import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';

import type { UserModel } from '@calator/schemas/user';
import { getMe } from '@calator/sdk/me';
import { enterSession, leaveSession } from '@calator/sdk/session';

import { ROUTES } from '../constants/routes.constants.ts';
import { useInitialLoad } from '../hooks/useInitialLoad.ts';

/**
 * Who the app thinks you are, and the two verbs that change it.
 *
 * There is no auth here and the UI says so — this is a demo account, framed honestly
 * (AGENTS.md, "Identity (no auth by design)"). What the context is FOR is keeping one
 * copy of the user in the client: the header avatar, the favorites list and the checkout
 * guest fields all want the same person, and three independent `getMe()` calls would be
 * three chances to disagree.
 *
 * WHY THE USER IS FETCHED AND NOT PASSED DOWN. The server layout knows the cookie is
 * there, so it could look the record up and hand it over as a prop — and the avatar would
 * be in the first byte of HTML. It deliberately doesn't: a user is domain data, and
 * domain data crosses the wire through the SDK (AGENTS.md, "CSR by design"). A layout
 * that reads `@calator/db` for an avatar is how RSC data fetching gets in through the
 * side door, one harmless-looking field at a time. The cost is one `GET /api/me` and an
 * avatar that resolves a beat late, which `AppUserMenu` covers with a placeholder.
 *
 * `enter`/`leave` go through `/api/session`, which is the only thing that writes the
 * identity cookie. A client writing `document.cookie` would walk around the "no userId
 * from request bodies" rule by a different door.
 */

export interface CurrentUserContextType {
  user: UserModel | null;
  /** True while `getMe()` is in flight on first load — the avatar's pending state. */
  isLoading: boolean;
  /** True while `enter` or `leave` is in flight — the button's pending state. */
  isPending: boolean;
  enter: () => Promise<UserModel | null>;
  leave: () => Promise<void>;
}

const CurrentUserContext = createContext<CurrentUserContextType | null>(null);

export function useCurrentUser(): CurrentUserContextType {
  const context = useContext(CurrentUserContext);

  if (!context) {
    throw new Error('useCurrentUser must be used inside <CurrentUserProvider>.');
  }

  return context;
}

export interface CurrentUserProviderProps extends PropsWithChildren {
  /**
   * Whether the session cookie was present on the request.
   *
   * Cookie PRESENCE is request state, not domain data, so the server may read it — and
   * knowing it means the welcome gate never fires a `getMe()` it has no use for.
   */
  hasSession: boolean;
}

export function CurrentUserProvider({ hasSession, children }: CurrentUserProviderProps) {
  const router = useRouter();
  const [user, setUser] = useState<UserModel | null>(null);
  const [isLoading, setIsLoading] = useState(hasSession);
  const [isPending, setIsPending] = useState(false);

  const load = useCallback(async () => {
    if (!hasSession) {
      setUser(null);
      setIsLoading(false);

      return;
    }

    setIsLoading(true);

    try {
      setUser(await getMe());
    } catch {
      // A cookie naming a user the seed no longer has is stale, not broken. Treating it
      // as signed-out sends the visitor back through the gate, which reissues it.
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, [hasSession]);

  useInitialLoad(load, [hasSession]);

  const enter = useCallback(async () => {
    setIsPending(true);

    try {
      const entered = await enterSession();
      setUser(entered);

      return entered;
    } finally {
      setIsPending(false);
    }
  }, []);

  const leave = useCallback(async () => {
    setIsPending(true);

    try {
      await leaveSession();
      setUser(null);
      // `refresh()` and not only a push: the server shell branches on the cookie, so it
      // has to re-render or the app chrome keeps standing around the person who left.
      router.refresh();
      router.push(ROUTES.welcome);
    } finally {
      setIsPending(false);
    }
  }, [router]);

  const value = useMemo<CurrentUserContextType>(
    () => ({ user, isLoading, isPending, enter, leave }),
    [user, isLoading, isPending, enter, leave],
  );

  return <CurrentUserContext.Provider value={value}>{children}</CurrentUserContext.Provider>;
}
