import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

import '@testing-library/jest-dom/vitest';

/**
 * Test environment for the design system.
 *
 * The `/vitest` entry point of jest-dom registers its matchers against vitest's
 * `expect` AND augments vitest's `Assertion` interface, so importing it here is what
 * makes `toHaveAccessibleDescription` exist at runtime *and* typecheck. Importing the
 * bare `@testing-library/jest-dom` would register the matchers but leave `tsc` unaware
 * of them — the failure mode is green tests and a red typecheck.
 *
 * `cleanup` unmounts every rendered tree between tests. Testing Library only does this
 * automatically when a global `afterEach` exists at import time, which is fragile to
 * rely on; doing it explicitly means a component that leaks a portal (Dialog, Sheet,
 * Toast all portal) cannot bleed its DOM into the next test's queries.
 */
afterEach(() => {
  cleanup();
});

/**
 * jsdom implements no layout, so it ships no `matchMedia`. Radix and Motion both call
 * it on mount — Motion for `prefers-reduced-motion`, Radix for its own media queries —
 * and an undefined `matchMedia` throws before a single assertion runs.
 *
 * The stub reports `matches: false`, i.e. "motion is allowed", because that is the
 * branch worth testing: the reduced-motion path renders strictly less than the full
 * path, so exercising the full path covers both.
 */
if (typeof window !== 'undefined' && window.matchMedia === undefined) {
  window.matchMedia = (query: string): MediaQueryList =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

/**
 * Radix measures its triggers to position portalled content and uses ResizeObserver to
 * stay correct as they change. jsdom has no such API, so without this stub every Select
 * and Dialog test dies on mount rather than on the thing it means to assert.
 */
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {}
    unobserve() {}
  };
}

/**
 * The Pointer Events capture API and `scrollIntoView`, both unimplemented in jsdom.
 *
 * Radix's Select uses pointer capture to keep tracking the pointer when it leaves the
 * trigger mid-drag (the press-drag-release gesture that native `<select>` has on
 * desktop), and scrolls the active item into view when the listbox opens. Neither has
 * observable behaviour in a layout-less DOM, so these are no-ops — but they must EXIST,
 * because the calls happen inside an event handler and an exception there escapes as an
 * unhandled error that vitest reports separately from the test, which is why the failure
 * reads as "2 unhandled errors" rather than as a normal assertion failure.
 *
 * `hasPointerCapture` returns false: no test drives a real drag, so "this element is not
 * currently capturing" is the honest answer rather than a convenient one.
 */
if (typeof Element !== 'undefined') {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.setPointerCapture ??= () => {};
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
}
