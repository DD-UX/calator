import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    // `tests/` and `*.spec.ts` are the Playwright a11y sweep, which drives a real
    // browser against a running Storybook. Vitest would happily collect those files
    // and then fail on `@playwright/test`'s own `test()` — two runners, one glob.
    exclude: ['**/node_modules/**', '**/dist/**', '**/tests/**', '**/*.spec.ts'],
  },
});
