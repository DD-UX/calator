import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

/**
 * Vitest ran here with zero configuration for as long as every test lived beside a
 * server helper that imported nothing but relative paths. The moment a tested module
 * imports `~/…` that stops being true: the alias is declared in `tsconfig.json`, which
 * Vitest does not read, so the resolver simply fails to find it.
 *
 * Declared here rather than by adding `vite-tsconfig-paths` — one alias is not worth a
 * dependency and a plugin's resolution order to reason about.
 */
export default defineConfig({
  /**
   * Next.js compiles JSX itself, so `packages/config/tsconfig/next.json` sets
   * `"jsx": "preserve"` — which is correct for the app and wrong for anything that is not
   * Next. Vitest reads that setting, leaves the JSX untransformed, and every `.test.tsx`
   * in this workspace dies at parse time with "Unexpected JSX expression".
   *
   * Stated here rather than changed in the tsconfig: `preserve` is what the framework
   * wants, and this is the one consumer that has to be told otherwise. `packages/ui` never
   * hit this because a react-library tsconfig already says `react-jsx`.
   */
  oxc: { jsx: { runtime: 'automatic' } },
  resolve: {
    alias: {
      '~': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    /**
     * `jsdom`, not `node`, because the tests that follow this config are for components
     * and browser-side helpers. The server-helper tests that predate it are unaffected —
     * they mock `next/headers` and never look at a `document`.
     */
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    exclude: ['**/node_modules/**', '**/.next/**'],
  },
});
