'use client';

import { Heart } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@calator/ui/components/Button';
import { FlexItem } from '@calator/ui/components/FlexItem';

import { StateEmpty } from '~/features/common/components/StateEmpty.tsx';
import { StateError } from '~/features/common/components/StateError.tsx';
import { ROUTES } from '~/features/common/constants/routes.constants.ts';
import { useFavorites } from '~/features/common/context/Favorites.context.tsx';

import { FavoritesGrid } from './FavoritesGrid.tsx';
import { FavoritesSkeleton } from './FavoritesSkeleton.tsx';

/**
 * The favorites page content — consumes `useFavorites()` and renders its three states.
 *
 * FavoritesProvider already owns the list, the optimistic writes, and the rollback. This
 * component adds no second source of truth — no local copy, no second `getFavorites()`
 * call, no re-derived count. It renders what the context holds, and when that says "ready
 * and empty", the empty state appears without a reload.
 *
 * `<h2>` for the heading, not `<h1>`. AppHeader deliberately renders no heading (see its
 * comments), so this page owns its own — but `<h1>` is reserved for the brand
 * (AGENTS.md). The page says "Your Favorites" at `<h2>`, and the document outline steps
 * down from there.
 */

export function FavoritesContent() {
  const { favorites, isLoading, error, reload } = useFavorites();

  // First load: structural skeletons — same card dimensions and grid, zero layout shift.
  // NOT behind `useDelayedFlag` — skeletons are the anti-shift tool, the delayed flag is
  // for mutations. Initial load IS the moment, no delay.
  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <h2 className="text-ink mb-6 text-2xl font-semibold">Your Favorites</h2>
        <FavoritesSkeleton />
      </div>
    );
  }

  // Error state: kept by the context instead of toasted, precisely so this page can
  // render it properly — a request nobody asked for should not shout on every screen
  // that merely draws hearts.
  if (error) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <h2 className="text-ink mb-6 text-2xl font-semibold">Your Favorites</h2>
        {/* `level={3}`: the "Your Favorites" heading right above it is the page's h2. */}
        <StateError error={error} onRetry={reload} level={3} />
      </div>
    );
  }

  // Empty state: someone with no favorites needs somewhere to go, not a shrug. The action
  // is a link to `/stays`, where things TO favorite live.
  if (favorites.length === 0) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <h2 className="text-ink mb-6 text-2xl font-semibold">Your Favorites</h2>
        <StateEmpty
          title="No favorites yet"
          description="Tap the heart on any stay to save it here for later."
          icon={<Heart className="size-12" strokeWidth={1.5} aria-hidden="true" />}
          action={
            <Button asChild variant="secondary">
              <Link href={ROUTES.stays}>Browse stays</Link>
            </Button>
          }
          level={3}
        />
      </div>
    );
  }

  // The happy path: a grid of cards. Each favorite carries its whole stay, so the cards
  // render immediately with no second fetch. The heart on each card reads the same
  // context, so a card and the page it sits on can never disagree about a stay.
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <FlexItem align="center" justify="between" gap="md" className="mb-6 flex-wrap">
        <h2 className="text-ink text-2xl font-semibold">Your Favorites</h2>
        <p className="text-ink-muted text-xs tracking-wide uppercase">
          {favorites.length} {favorites.length === 1 ? 'stay' : 'stays'} saved
        </p>
      </FlexItem>
      <FavoritesGrid favorites={favorites} />
    </div>
  );
}
