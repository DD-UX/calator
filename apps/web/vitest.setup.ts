import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

import '@testing-library/jest-dom/vitest';
import '@calator/config/vitest/jsdom-stubs';

/**
 * Test environment for the app.
 *
 * Deliberately the same two concerns as the design system's setup, because the app
 * renders the design system: the jest-dom matchers (via the `/vitest` entry point, which
 * also augments the `Assertion` interface so `tsc` knows about them) and an explicit
 * unmount between tests so a portalled Dialog or Sheet cannot bleed into the next test's
 * queries.
 *
 * The jsdom stubs those primitives need on mount are imported from `@calator/config`
 * rather than copied — see that file for why each one exists.
 */
afterEach(() => {
  cleanup();
});
