import { defineConfig, devices } from '@playwright/test';

/**
 * The browser suite: the golden path and the guardrails, against a real build.
 *
 * WHY THIS FILE DELETES ENVIRONMENT VARIABLES BEFORE ANYTHING ELSE RUNS. `packages/db`
 * chooses its world by environment: with nothing set it opens the local file, and with
 * `CALATOR_DB_URL` set it speaks to Turso. A developer who has exported those for a
 * deploy — or who ran `db:seed:remote` in the same shell — would otherwise point this
 * suite at the hosted database and let it write bookings there. Deleted rather than
 * blanked, because the client tests for PRESENCE: `CALATOR_DB_URL=''` is set, and an
 * empty URL fails at connect time with a message that says nothing about why.
 *
 * The deletion happens at module scope, above `defineConfig`, so it is done before the
 * global setup and before the web server are spawned and inherit this process's env.
 */
for (const key of Object.keys(process.env)) {
  if (key.startsWith('CALATOR_')) delete process.env[key];
}

/**
 * Its own port, so a `pnpm dev` on 3000 and a manual `next start` on 3100 can both be
 * running while this suite does its thing. `reuseExistingServer` is off for the same
 * reason it always should be in a suite that asserts on shipped behaviour: reusing
 * whatever happens to be listening means the run may be testing last week's build.
 */
const PORT = 3210;
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: './specs',
  /**
   * The suite writes bookings, favourites and reviews into one shared SQLite file, so
   * two workers racing on the same stay would make each other's assertions flicker.
   * Serial is also the honest choice for a suite this small — the wall-clock saving
   * would be seconds, and a flaky suite costs far more than that on the first failure
   * someone cannot reproduce.
   */
  fullyParallel: false,
  workers: 1,
  /**
   * No retries. A retry turns a real intermittent bug into a green run with a footnote,
   * and this suite's whole value is that it tells the truth about the shipped build.
   */
  retries: 0,
  forbidOnly: true,
  reporter: [['list'], ['html', { open: 'never' }]],
  globalSetup: './global-setup.ts',
  timeout: 45_000,
  expect: { timeout: 10_000 },

  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },

  /**
   * Two projects, because the app has two layouts and only one of them is exercised by
   * a desktop viewport: the details page swaps its sticky side panel for a fixed bottom
   * bar, and the filters move into a Sheet. A suite that only ran at 1440 would never
   * open either.
   */
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],

  /**
   * A production build, not `next dev`. Dev-mode React double-invokes effects and serves
   * unminified, differently-chunked code; the thing being graded is the build, so that
   * is the thing under test. `next build` is part of the command because a stale `.next`
   * would silently test the previous commit.
   */
  webServer: {
    command: `pnpm --filter web build && pnpm --filter web start --port ${PORT}`,
    url: `${BASE_URL}/api/health`,
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: 'pipe',
    stderr: 'pipe',
    cwd: '../..',
  },
});
