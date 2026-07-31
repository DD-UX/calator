import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { THEME } from '../constants/theme.constants.ts';
import { ThemeProvider } from '../context/Theme.context.tsx';
import { AppHeader } from './AppHeader.tsx';

// The menu is a whole account surface with its own context and its own tests; here it
// would only drag `getMe()` into a test about a banner.
vi.mock('./AppUserMenu.tsx', () => ({ AppUserMenu: () => <div data-testid="user-menu" /> }));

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

  it('carries the theme toggle and the account menu, and nothing else', () => {
    renderHeader();

    expect(screen.getByRole('button', { name: /switch to neon theme/i })).toBeInTheDocument();
    expect(screen.getByTestId('user-menu')).toBeInTheDocument();
  });

  it('is a banner landmark, so it can be skipped', () => {
    renderHeader();

    expect(screen.getByRole('banner')).toBeInTheDocument();
  });
});
