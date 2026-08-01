'use client';

import { Heart } from 'lucide-react';
import Link from 'next/link';

import { Badge } from '@calator/ui/components/Badge';

import { ROUTES } from '../constants/routes.constants.ts';
import { useFavorites } from '../context/Favorites.context.tsx';

/**
 * The favourites shortcut in the header, carrying a live count.
 *
 * IT IS LIVE FOR FREE, and that is the reason `FavoritesContext` holds the whole list in
 * one place. The badge reads the same array every heart writes to, and those writes are
 * optimistic — so favouriting from a card on `/stays`, from the details page, or from the
 * favorites grid itself moves this number in the same frame as the heart fills. A header
 * that fetched its own count would lag every one of those, and would disagree with the
 * page whenever a write rolled back.
 *
 * THE COUNT IS POSITIONED, NOT LAID OUT. The badge sits absolutely in the corner of a
 * fixed 40px box, so it can appear at one, and vanish again at zero, without moving the
 * theme toggle or the account chip beside it. A counter in the flow would shift the whole
 * sticky header the moment `GET /api/favorites` answered — which is exactly the reflow
 * skeletons exist to prevent, solved here by geometry instead.
 *
 * ZERO SHOWS NOTHING. "Favorites (0)" is a badge whose only message is that it has no
 * message; the empty state on the page is where that conversation belongs.
 *
 * THE NUMBER IS READ ONCE, NOT TWICE: it lives in the `aria-label`, and the badge that
 * draws it is `aria-hidden`. Without that, the control announces "3, Favorites (3)".
 * There is deliberately no live region either — the heart that caused the change already
 * announces itself through `aria-pressed`, and a second announcement from the header
 * would narrate every toggle twice.
 *
 * The heart here is an OUTLINE in `text-ink`, never `--cal-heart`: the colour grammar
 * scopes that red to the favorite fill, and this is a link to a page, not a control that
 * loves something.
 */

export function AppFavoritesLink() {
  const { favorites, isLoading } = useFavorites();
  const count = favorites.length;

  return (
    <Link
      href={ROUTES.favorites}
      // While the list is still in flight the count is unknown, and "Favorites (0)" would
      // be a claim rather than a gap. The plain name is honest until the number is real.
      aria-label={isLoading ? 'Favorites' : `Favorites (${count})`}
      className="border-border bg-surface text-ink hover:bg-surface-raised focus-visible:ring-ring focus-visible:ring-offset-surface relative flex h-10 w-10 items-center justify-center rounded-md border transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
    >
      <Heart className="size-5" strokeWidth={1.5} aria-hidden="true" />

      {count > 0 && (
        <Badge
          variant="neutral"
          aria-hidden="true"
          className="absolute -top-1.5 -right-1.5 h-5 min-w-5 justify-center px-1 text-[0.625rem] leading-none"
        >
          {count}
        </Badge>
      )}
    </Link>
  );
}
