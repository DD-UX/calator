'use client';

import type { PropsWithChildren } from 'react';
import { createContext, useCallback, useContext, useState } from 'react';

import type { ThemeType } from '../constants/theme.constants.ts';
import { THEME_ATTRIBUTE, THEME_DEFAULT } from '../constants/theme.constants.ts';
import { writeThemeCookie } from '../helpers/theme.helpers.ts';

interface ThemeContextType {
  theme: ThemeType;
  setTheme: (theme: ThemeType) => void;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

export interface ThemeProviderProps extends PropsWithChildren {
  /**
   * Resolved from the cookie by the root layout, on the server, for THIS request.
   *
   * Passing it in rather than discovering it here is what makes the whole thing
   * flash-free: the server already rendered `data-theme` with this value, so React's
   * first client render agrees with the HTML it hydrated. Nothing is corrected after
   * paint, because nothing was wrong.
   */
  initialTheme: ThemeType;
}

/**
 * Owns the theme: the value, the DOM attribute, and the stored preference.
 *
 * `ThemeToggle` in the kit is presentational on purpose — it takes `theme` and
 * `onThemeChange` and touches neither storage nor the document — so this is the layer
 * that makes it real. Keeping it here rather than in the component is what lets the kit
 * be storied and unit-tested without a persistence mock.
 *
 * There is no `useEffect` anywhere in this file, and that is the point. Writing the
 * attribute and the cookie are things that happen BECAUSE the user pressed a button, so
 * they belong in the handler that ran when the user pressed the button. An effect
 * watching `theme` in order to write it would be the same work, later, with a dependency
 * array to get wrong and a double-fire in StrictMode to explain.
 *
 * The attribute is set imperatively rather than rendered, because it lives on `<html>` —
 * outside this provider's subtree, and outside anything React can re-render from here.
 */
export function ThemeProvider({ initialTheme, children }: ThemeProviderProps) {
  const [theme, setThemeState] = useState<ThemeType>(initialTheme);

  const setTheme = useCallback((next: ThemeType) => {
    setThemeState(next);
    document.documentElement.setAttribute(THEME_ATTRIBUTE, next);
    writeThemeCookie(next);
  }, []);

  return <ThemeContext value={{ theme, setTheme }}>{children}</ThemeContext>;
}

/**
 * Throws rather than falling back to a default, because a silent default here is the
 * bug that takes an afternoon: the toggle renders, it animates, it changes nothing, and
 * the component looks broken while the real fault is a missing provider several files
 * away.
 */
export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      `useTheme was called outside <ThemeProvider>. Mount it in the root layout with ` +
        `the theme resolved by getCurrentTheme() — without it the toggle updates its own ` +
        `icon and nothing else, and the preference is never persisted. Default is ` +
        `${THEME_DEFAULT}.`,
    );
  }

  return context;
}
