'use client';

import type { ThemeToggleProps } from '@calator/ui/components/ThemeToggle';
import { ThemeToggle } from '@calator/ui/components/ThemeToggle';

import { useTheme } from '../context/Theme.context.tsx';

/**
 * Everything the kit's toggle accepts EXCEPT the two props this adapter exists to supply.
 *
 * Derived rather than re-declared so presentational props the kit adds later pass through
 * without this file being touched — and so `className` keeps its exact optionality. Under
 * `exactOptionalPropertyTypes` a re-declared `className?: string` cannot be handed back to
 * a `className?: string` prop, because writing it out explicitly makes `undefined` a value
 * being passed rather than the prop being absent. Spreading sidesteps that entirely.
 */
export type AppThemeToggleProps = Omit<ThemeToggleProps, 'theme' | 'onThemeChange'>;

/**
 * The kit's presentational toggle, joined to the app's theme ownership.
 *
 * This adapter is the entire reason `ThemeToggle` can stay pure. It is two lines of
 * wiring and it lives here, in the app, rather than as a `useTheme` call inside the kit —
 * which would give a design-system component a hard dependency on this app's context and
 * make it unstoryable.
 */
export function AppThemeToggle(props: AppThemeToggleProps) {
  const { theme, setTheme } = useTheme();

  return <ThemeToggle theme={theme} onThemeChange={setTheme} {...props} />;
}
