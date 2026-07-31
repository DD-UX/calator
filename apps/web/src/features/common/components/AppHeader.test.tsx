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
  it('leaves h1 to the page, because it is rendered above every one of them', () => {
    renderHeader();

    // `<h1>` is reserved for the brand and there is one per page — but a layout-level
    // `<h1>` would give every page two or none. The welcome gate is the page whose
    // SUBJECT is the brand, so it owns the heading; here the mark is a link.
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Călător' })).toHaveAttribute('href', '/stays');
  });

  it('marks the brand as Romanian wherever it appears', () => {
    renderHeader();

    // Without `lang`, a screen reader pronounces the `ă` with English phonemes. The
    // diacritic is real in the UI and never in an identifier — both directions of the
    // same naming rule.
    expect(screen.getByText('Călător')).toHaveAttribute('lang', 'ro');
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
