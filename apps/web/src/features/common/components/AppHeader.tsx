'use client';

import Link from 'next/link';

import { FlexItem } from '@calator/ui/components/FlexItem';

import { ROUTES } from '../constants/routes.constants.ts';
import { AppThemeToggle } from './AppThemeToggle.tsx';
import { AppUserMenu } from './AppUserMenu.tsx';

/**
 * The chrome every signed-in screen wears: brand, theme toggle, account menu.
 *
 * THE BRAND IS NOT AN `<h1>` HERE. `<h1>` is reserved for the brand and there is one per
 * page (AGENTS.md) — but a header rendered inside a layout would put that `<h1>` above
 * every page's own heading, so each page would either have two `<h1>`s or none of its
 * own. The welcome gate is the page whose SUBJECT is the brand, so it owns the `<h1>`;
 * everywhere else the mark is a link and the page names itself.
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
        className="mx-auto w-full max-w-6xl px-4 py-3 sm:px-6"
      >
        <Link
          href={ROUTES.stays}
          className="focus-visible:ring-ring rounded-md focus-visible:ring-2 focus-visible:outline-none"
        >
          <span lang="ro" className="text-ink font-display text-xl font-semibold tracking-tight">
            Călător
          </span>
        </Link>

        <FlexItem align="center" gap="sm">
          <AppThemeToggle />
          <AppUserMenu />
        </FlexItem>
      </FlexItem>
    </header>
  );
}
