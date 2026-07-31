import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

/**
 * Vite config for the design system — its entire job is to put Tailwind into the
 * pipeline, and that job is not optional.
 *
 * `theme.css` starts with `@import 'tailwindcss'`, and without an adapter Vite
 * resolves that import to the package's stylesheet and stops there: you get the
 * `@layer theme, base, components, utilities` declaration, the `@theme` variables,
 * and NOT ONE UTILITY. That failure is silent — no error, no warning, just a
 * Storybook where `p-6` is `padding: 0px`, `bg-surface` is transparent and
 * `text-ink` falls back to black. It cost an afternoon of chasing "contrast
 * violations" that were really "no stylesheet".
 *
 * Storybook's react-vite framework merges this file, so wiring the plugin here
 * covers `storybook dev`, `build-storybook` and the axe sweep that drives it.
 * `apps/web` gets the same generator through `@tailwindcss/postcss`, because Next
 * runs CSS through PostCSS rather than Vite.
 *
 * Content detection is left to Tailwind's default: it walks up from the stylesheet
 * to the package root (the nearest `package.json`) and scans the sources there,
 * which is exactly `packages/ui/src`. No `@source` line to keep in sync with a
 * folder rename.
 */
export default defineConfig({
  plugins: [tailwindcss()],
});
