import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { THEME, THEME_ATTRIBUTE } from '../constants/theme.constants.ts';
import { ThemeProvider, useTheme } from './Theme.context.tsx';

function ThemeProbe() {
  const { theme, setTheme } = useTheme();

  return (
    <button type="button" onClick={() => setTheme(THEME.neon)}>
      {theme}
    </button>
  );
}

describe('ThemeProvider', () => {
  it('starts on the theme the server already rendered, not on a default', () => {
    // The whole anti-flash argument in one assertion: the provider adopts what the HTML
    // was rendered with, so React's first client render agrees with what it hydrated.
    render(
      <ThemeProvider initialTheme={THEME.neon}>
        <ThemeProbe />
      </ThemeProvider>,
    );

    expect(screen.getByRole('button')).toHaveTextContent(THEME.neon);
  });

  it('writes the attribute onto <html>, where the tokens are scoped', async () => {
    render(
      <ThemeProvider initialTheme={THEME.classic}>
        <ThemeProbe />
      </ThemeProvider>,
    );

    await userEvent.click(screen.getByRole('button'));

    // Set imperatively because `<html>` is outside this provider's subtree — React cannot
    // render an attribute onto an element it does not own.
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe(THEME.neon);
  });

  it('persists the choice so the next request renders it server-side', async () => {
    render(
      <ThemeProvider initialTheme={THEME.classic}>
        <ThemeProbe />
      </ThemeProvider>,
    );

    await userEvent.click(screen.getByRole('button'));

    expect(document.cookie).toContain(THEME.neon);
  });

  it('throws with a fixable message when the provider is missing', () => {
    // The silent-default alternative is the bug that takes an afternoon: the toggle
    // renders, it animates, and it changes nothing.
    expect(() => render(<ThemeProbe />)).toThrow(/ThemeProvider/);
  });
});
