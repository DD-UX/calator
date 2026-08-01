import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { THEME } from '../constants/theme.constants.ts';
import { ThemeProvider } from '../context/Theme.context.tsx';
import { AppHeader } from './AppHeader.tsx';

// Both of these read a context of their own and have their own tests; here they would
// only drag `getMe()` and `getFavorites()` into a test about a banner. Stubbed as markers
// so this file can still say WHERE they sit, which is the header's own business.
vi.mock('./AppUserMenu.tsx', () => ({ AppUserMenu: () => <div data-testid="user-menu" /> }));
vi.mock('./AppFavoritesLink.tsx', () => ({
  AppFavoritesLink: () => <div data-testid="favorites-link" />,
}));

function renderHeader() {
  return render(
    <ThemeProvider initialTheme={THEME.classic}>
      <AppHeader />
    </ThemeProvider>,
  );
}

describe('AppHeader', () => {
  it('owns the h1 on behalf of every page under it', () => {
    renderHeader();

    // `<h1>` is reserved for the brand, one per page, and everything else starts at
    // `<h2>`. Those two rules only hold together if the brand heading is rendered once in
    // the layout: pages that bring their own would each be a second one. So the mark is
    // the `<h1>`, and it is still the link home.
    expect(screen.getByRole('heading', { level: 1, name: 'Călător' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Călător' })).toHaveAttribute('href', '/stays');
  });

  it('marks the brand as Romanian wherever it appears', () => {
    renderHeader();

    // Without `lang`, a screen reader pronounces the `ă` with English phonemes. The
    // diacritic is real in the UI and never in an identifier — both directions of the
    // same naming rule.
    // Asserted on the heading rather than on the link inside it: `lang` belongs on the
    // element that spans the foreign word, and the whole heading is that word.
    expect(screen.getByRole('heading', { level: 1 })).toHaveAttribute('lang', 'ro');
  });

  it('carries the theme toggle, the favourites shortcut and the account menu, in that order', () => {
    const { container } = renderHeader();

    const toggle = screen.getByRole('button', { name: /switch to neon theme/i });
    const favorites = screen.getByTestId('favorites-link');
    const menu = screen.getByTestId('user-menu');

    expect(toggle).toBeInTheDocument();
    expect(menu).toBeInTheDocument();

    // Order is the assertion, not just presence: the favourites count sits BETWEEN the
    // toggle and the chip, and DOM order is what both the tab ring and a screen reader
    // walk. A stack that renders the right three things in the wrong sequence reads wrong
    // to everyone who is not using a mouse.
    const actions = [...container.querySelectorAll('[data-testid], button')];
    expect(actions.indexOf(toggle)).toBeLessThan(actions.indexOf(favorites));
    expect(actions.indexOf(favorites)).toBeLessThan(actions.indexOf(menu));
  });

  it('is a banner landmark, so it can be skipped', () => {
    renderHeader();

    expect(screen.getByRole('banner')).toBeInTheDocument();
  });
});
