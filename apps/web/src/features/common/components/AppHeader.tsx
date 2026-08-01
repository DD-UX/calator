'use client';

import Link from 'next/link';

import { FlexItem } from '@calator/ui/components/FlexItem';

import { ROUTES } from '../constants/routes.constants.ts';
import { AppFavoritesLink } from './AppFavoritesLink.tsx';
import { AppThemeToggle } from './AppThemeToggle.tsx';
import { AppUserMenu } from './AppUserMenu.tsx';

/**
 * The chrome every signed-in screen wears: brand, theme toggle, favourites, account menu.
 *
 * THE BRAND IS THE `<h1>`, and it lives here so that every page inherits exactly one.
 * AGENTS.md reserves `<h1>` for the brand and starts everything else at `<h2>`; a
 * layout-level `<h1>` is the only arrangement that satisfies both halves of that at once.
 * Pages below therefore open at `<h2>` — the stay name, "Your Favorites", "Search Stays"
 * are all subjects WITHIN the site, and the outline says so.
 *
 * (The welcome gate renders its own `<h1>`. It sits outside the `(app)` group, has no
 * header, and is the one screen whose subject really is the brand.)
 *
 * Visually it is `text-xl`, not a banner: the tag is a statement about document
 * hierarchy, and size is a separate token choice.
 *
 * `lang="ro"` on the word, everywhere it appears: `Călător` is Romanian, and without it a
 * screen reader pronounces the `ă` with English phonemes. The diacritic is real in the UI
 * and never in an identifier — that is the naming rule in both directions.
 */

export function AppHeader() {
  return (
    <header className="border-border-subtle bg-surface/85 sticky top-0 z-40 border-b backdrop-blur">
      <FlexItem
        align="center"
        justify="between"
        gap="md"
        // Height from the published token rather than from padding, so the sticky
        // booking panel can offset by a number this header actually agrees to.
        className="mx-auto h-[calc(var(--app-header-height)-1px)] w-full max-w-6xl px-4 sm:px-6"
      >
        <h1 lang="ro" className="text-ink font-display text-xl font-semibold tracking-tight">
          <Link
            href={ROUTES.stays}
            className="focus-visible:ring-ring rounded-md focus-visible:ring-2 focus-visible:outline-none"
          >
            Călător
          </Link>
        </h1>

        {/*
          `md` and not `sm`, because the favourites count hangs 6px outside its own box and
          the avatar's ring hangs 4px outside its image. At 8px those two overhangs leave
          about a pixel between them and the pair reads as one smudged control; 16px is
          what it costs to keep three separate things looking separate.
        */}
        <FlexItem align="center" gap="md">
          <AppThemeToggle />
          <AppFavoritesLink />
          <AppUserMenu />
        </FlexItem>
      </FlexItem>
    </header>
  );
}
