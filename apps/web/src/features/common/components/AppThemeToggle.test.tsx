import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { THEME, THEME_ATTRIBUTE } from '../constants/theme.constants.ts';
import { ThemeProvider } from '../context/Theme.context.tsx';
import { AppThemeToggle } from './AppThemeToggle.tsx';

describe('AppThemeToggle', () => {
  it("joins the kit's presentational toggle to the app's theme ownership", async () => {
    // This adapter is the entire reason `ThemeToggle` can stay pure — the kit component
    // knows nothing about cookies or `<html>`, and everything it needs arrives as props.
    render(
      <ThemeProvider initialTheme={THEME.classic}>
        <AppThemeToggle />
      </ThemeProvider>,
    );

    await userEvent.click(screen.getByRole('button'));

    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe(THEME.neon);
  });

  it('passes presentational props straight through to the kit', () => {
    render(
      <ThemeProvider initialTheme={THEME.classic}>
        <AppThemeToggle className="ml-auto" />
      </ThemeProvider>,
    );

    // The props type is derived by `Omit` rather than re-declared, so anything the kit
    // adds later reaches it without this file being touched. This is that path working.
    expect(screen.getByRole('button')).toHaveClass('ml-auto');
  });
});
