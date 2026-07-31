'use client';

import type { PropsWithChildren } from 'react';
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

import type { FavoriteWithStayModel } from '@calator/schemas/favorite';
import type { StayModel } from '@calator/schemas/stay';
import { isApiError } from '@calator/sdk/errors';
import { addFavorite, getFavorites, removeFavorite } from '@calator/sdk/favorites';
import { toast } from '@calator/ui/components/Toast';

import { useInitialLoad } from '../hooks/useInitialLoad.ts';

/**
 * Every favourite in the app, held once.
 *
 * `GET /api/favorites` returns the stays themselves, not just ids — so this one request
 * answers both questions the app asks about favourites: "is this heart filled?" on every
 * card, and "what is on my list?" on the favorites page. Splitting them into a context
 * for the hearts and a fetch for the page would be two requests and two chances for the
 * page and the heart beside it to disagree.
 *
 * The id `Set` is derived, not stored. The question a heart asks is "am I in it?", which
 * is `O(1)` against a Set and `O(n)` against the array per card (AGENTS.md — key-based
 * lookups use `Map`/`Record`, not `array.find` per lookup).
 *
 * WRITES ARE OPTIMISTIC, AND THE ROLLBACK IS THE POINT. A heart that waits for a
 * round-trip feels broken; a heart that lies when the round-trip fails IS broken. The
 * list is updated immediately and restored from the pre-write snapshot on failure, with
 * a toast that says what happened.
 *
 * `add` takes the whole stay rather than an id for exactly that reason: an optimistic
 * insert has to produce a renderable row, and an id alone would make the favorites page
 * flash a blank card until the next reload filled it in.
 */

export interface FavoritesContextType {
  favorites: readonly FavoriteWithStayModel[];
  stayIds: ReadonlySet<StayModel['id']>;
  isLoading: boolean;
  /** The last load failure, kept so the favorites page can render it. Null once loaded. */
  error: unknown;
  isFavorite: (stayId: StayModel['id']) => boolean;
  add: (stay: StayModel) => Promise<void>;
  remove: (stayId: StayModel['id']) => Promise<void>;
  toggle: (stay: StayModel) => Promise<void>;
  /** Re-read from the server. The favorites page offers it as retry after a failed load. */
  reload: () => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextType | null>(null);

export function useFavorites(): FavoritesContextType {
  const context = useContext(FavoritesContext);

  if (!context) {
    throw new Error('useFavorites must be used inside <FavoritesProvider>.');
  }

  return context;
}

export interface FavoritesProviderProps extends PropsWithChildren {
  /** Outside the gate there is nobody to have favourites — skip the request entirely. */
  enabled?: boolean;
}

export function FavoritesProvider({ enabled = true, children }: FavoritesProviderProps) {
  const [favorites, setFavorites] = useState<readonly FavoriteWithStayModel[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [isLoading, setIsLoading] = useState(enabled);

  // The in-flight stay ids, so a double-click cannot fire two writes for one heart. A
  // ref and not state: nothing renders differently for it, and a re-render between the
  // check and the set would be a race with itself.
  const pendingRef = useRef<Set<StayModel['id']>>(new Set());

  const reload = useCallback(async () => {
    if (!enabled) {
      setIsLoading(false);

      return;
    }

    setIsLoading(true);

    try {
      const response = await getFavorites();
      setFavorites(response.items);
      setError(null);
    } catch (caught) {
      // Kept, not toasted. The favorites PAGE surfaces this through `StateError`; a
      // toast on every screen that merely renders hearts would be noise about a request
      // nobody asked for.
      setFavorites([]);
      setError(caught);
    } finally {
      setIsLoading(false);
    }
  }, [enabled]);

  useInitialLoad(reload, [enabled]);

  const write = useCallback(
    async (stay: StayModel, next: 'add' | 'remove') => {
      if (pendingRef.current.has(stay.id)) return;
      pendingRef.current.add(stay.id);

      const snapshot = favorites;

      setFavorites((current) =>
        next === 'add'
          ? [
              // Prepended, because the server orders newest first and the optimistic row
              // should land where the real one will.
              { userId: '', stayId: stay.id, createdAt: new Date().toISOString(), stay },
              ...current.filter((favorite) => favorite.stayId !== stay.id),
            ]
          : current.filter((favorite) => favorite.stayId !== stay.id),
      );

      try {
        // `PUT`/`DELETE` on an addressed resource, never a toggle endpoint — a retry
        // after a flaky network must not become the opposite of what was asked for.
        if (next === 'add') await addFavorite(stay.id);
        else await removeFavorite(stay.id);
      } catch (caught) {
        setFavorites(snapshot);
        toast.error(
          isApiError(caught) && caught.status === 401
            ? 'Enter the demo account to save favourites.'
            : 'That did not save. Try again.',
        );
      } finally {
        pendingRef.current.delete(stay.id);
      }
    },
    [favorites],
  );

  const stayIds = useMemo(() => new Set(favorites.map((favorite) => favorite.stayId)), [favorites]);

  const isFavorite = useCallback((stayId: StayModel['id']) => stayIds.has(stayId), [stayIds]);

  const add = useCallback((stay: StayModel) => write(stay, 'add'), [write]);
  const remove = useCallback(
    async (stayId: StayModel['id']) => {
      const existing = favorites.find((favorite) => favorite.stayId === stayId);

      if (existing) await write(existing.stay, 'remove');
    },
    [favorites, write],
  );

  const toggle = useCallback(
    (stay: StayModel) => write(stay, stayIds.has(stay.id) ? 'remove' : 'add'),
    [stayIds, write],
  );

  const value = useMemo<FavoritesContextType>(
    () => ({ favorites, stayIds, isLoading, error, isFavorite, add, remove, toggle, reload }),
    [favorites, stayIds, isLoading, error, isFavorite, add, remove, toggle, reload],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}
