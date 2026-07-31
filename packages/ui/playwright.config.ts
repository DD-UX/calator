import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // No retries, on CI or off it. An axe violation is deterministic — the same markup
  // fails the same rule every time — so a retry only spends three times as long
  // arriving at the identical report.
  retries: 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'list',
  // No `timeout` here on purpose. Each test in this suite costs a multiple of the number
  // of stories, which a config file cannot know, so the sweep sizes its own budget once
  // it has read the index (see `AXE_BUDGET_MS_PER_STORY` in `tests/a11y.spec.ts`). The
  // default stays in force for anything shorter that lands here later.
  use: {
    baseURL: 'http://127.0.0.1:6006',
    trace: 'on-first-retry',
  },
  // NOTE: `use.reducedMotion` is deliberately NOT set here. It looks like the obvious way
  // to freeze Dialog and Sheet at their resting state — axe factors ancestor opacity into
  // its contrast maths, so a mid-fade overlay reports every string inside it as a contrast
  // failure — but the option is silently ignored once a project spreads `devices[...]`
  // over `use`. Verified in the browser rather than assumed: with it set,
  // `matchMedia('(prefers-reduced-motion: reduce)').matches` was still `false` and the
  // dialog was sampled at `opacity: 0.217`. The sweep waits for animations to finish
  // instead (see `waitForStoryToSettle`), which is both reliable and a truer test: it
  // measures the components as they actually ship, animation included.
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'pnpm storybook',
    url: 'http://127.0.0.1:6006',
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  },
});
