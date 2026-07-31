import type { RenderOptions, RenderResult } from '@testing-library/react';
import type { PropsWithChildren, ReactElement } from 'react';
import { render } from '@testing-library/react';
import { MotionConfig } from 'motion/react';

/**
 * Rendering helpers for components whose mount/unmount is owned by Motion.
 *
 * THE TESTING PROBLEM: `AnimatePresence` does not remove an exiting child when
 * React stops rendering it — it removes it when the exit animation REPORTS that
 * it finished. So the assertion "the closed dialog is gone" is not true on the
 * next tick; it becomes true some number of animation frames later, and how many
 * depends on a duration written in the component. A test that asserts
 * synchronously fails on correct code; a test that sleeps a fixed number of
 * milliseconds is a flake with a timer attached.
 *
 * THE FIX, and why it is not a cheat: Motion already publishes a switch for
 * this. `<MotionConfig reducedMotion="always">` makes `useReducedMotion()`
 * return true throughout the tree, which is the SAME signal a real user with
 * `prefers-reduced-motion: reduce` sends — and every animated primitive in this
 * kit is already written to collapse its durations to zero under it. So this
 * wrapper does not stub Motion out or mock a module; it exercises a supported
 * production configuration whose observable behaviour (present → absent, no
 * intermediate frames) is the one worth asserting on.
 *
 * Presence changes are still asynchronous even at zero duration, so pair this
 * with `findBy*` / `waitForElementToBeRemoved` rather than a bare `queryBy*`.
 *
 * Use plain `render` when the animation itself is the subject — an initial
 * `opacity: 0`, a `data-state` handoff — and this when the subject is what ends
 * up in the document.
 */
function InstantMotion({ children }: PropsWithChildren) {
  return <MotionConfig reducedMotion="always">{children}</MotionConfig>;
}

export function renderWithInstantMotion(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>,
): RenderResult {
  return render(ui, { wrapper: InstantMotion, ...options });
}
