import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

import '@testing-library/jest-dom/vitest';
import '@calator/config/vitest/jsdom-stubs';

/**
 * Test environment for the design system.
 *
 * The `/vitest` entry point of jest-dom registers its matchers against vitest's
 * `expect` AND augments vitest's `Assertion` interface, so importing it here is what
 * makes `toHaveAccessibleDescription` exist at runtime *and* typecheck. Importing the
 * bare `@testing-library/jest-dom` would register the matchers but leave `tsc` unaware
 * of them — the failure mode is green tests and a red typecheck.
 *
 * The jsdom stubs the kit's primitives need on mount (`matchMedia`, `ResizeObserver`,
 * pointer capture) moved to `@calator/config` when `apps/web` started rendering those
 * same primitives under jsdom and needed the identical forty lines.
 *
 * `cleanup` unmounts every rendered tree between tests. Testing Library only does this
 * automatically when a global `afterEach` exists at import time, which is fragile to
 * rely on; doing it explicitly means a component that leaks a portal (Dialog, Sheet,
 * Toast all portal) cannot bleed its DOM into the next test's queries.
 */
afterEach(() => {
  cleanup();
});
