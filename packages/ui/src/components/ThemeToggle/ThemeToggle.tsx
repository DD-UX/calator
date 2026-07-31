'use client';

// Renders `motion.*` elements and calls `useReducedMotion` — client features both. See
// Button.tsx for the full story of why an inherited boundary is not a declared one.
import type { Transition } from 'motion/react';
import { Moon, Sun } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

import { cn } from '../../lib/cn.ts';
import { usePressPreset } from '../motion/pressVariants.ts';

/**
 * ThemeToggle component — controlled toggle between 'classic' and 'neon'.
 *
 * PRESENTATIONAL BY DESIGN:
 * This component takes `theme` and `onThemeChange` and does NOT read or write
 * document/localStorage. Persistence is the app's job, so the component stays
 * testable and Storybook-drivable. The app layer wires the theme to
 * [data-theme] on the root and persists the choice; the component is just a
 * button with two states.
 *
 * Why this separation? A component that reads from and writes to the DOM is
 * harder to test (needs a full browser environment with the right setup),
 * harder to story (Storybook would need to mock the persistence layer), and
 * harder to reason about (side effects at a distance). By keeping the component
 * pure and controlled, we gain simplicity and composability.
 *
 * MOTION:
 * Icons crossfade with opacity and a subtle rotate. Under reduced motion, they
 * swap instantly (no transition).
 *
 * ACCESSIBILITY:
 * The aria-label describes the ACTION ("Switch to neon theme") rather than the
 * current state ("Current theme is classic"), so the user knows what will
 * happen when they press the button.
 */

type ThemeType = 'classic' | 'neon';

export interface ThemeToggleProps {
  theme: ThemeType;
  onThemeChange: (theme: ThemeType) => void;
  className?: string;
}

export function ThemeToggle({ theme, onThemeChange, className }: ThemeToggleProps) {
  const reducedMotion = useReducedMotion();
  const pressPreset = usePressPreset(false);

  const nextTheme = theme === 'classic' ? 'neon' : 'classic';
  const ariaLabel = `Switch to ${nextTheme} theme`;

  const handleToggle = () => {
    onThemeChange(nextTheme);
  };

  /**
   * Annotated rather than inferred: without the `Transition` annotation the literal
   * `'easeInOut'` widens to `string`, and Motion's `ease` accepts only its own `Easing`
   * union — so the inferred object stops being assignable to the `transition` prop. The
   * annotation also makes this the one place a bad easing name is caught.
   *
   * The icon crossfade is a state change, not a press, so it is NOT one of the kit's
   * press presets — it is a plain tween that collapses to zero duration under reduced
   * motion, which swaps the icons instantly instead of sliding them.
   */
  const transition: Transition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.3, ease: 'easeInOut' };

  return (
    <motion.button
      type="button"
      onClick={handleToggle}
      aria-label={ariaLabel}
      className={cn(
        'border-border bg-surface text-ink relative flex h-10 w-10 items-center justify-center rounded-md border',
        'focus-visible:ring-ring focus-visible:ring-offset-surface focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
        className,
      )}
      {...pressPreset}
    >
      <motion.div
        initial={false}
        animate={{
          opacity: theme === 'classic' ? 1 : 0,
          rotate: theme === 'classic' ? 0 : -90,
          scale: theme === 'classic' ? 1 : 0.8,
        }}
        transition={transition}
        className="absolute"
      >
        <Sun className="h-5 w-5" />
      </motion.div>
      <motion.div
        initial={false}
        animate={{
          opacity: theme === 'neon' ? 1 : 0,
          rotate: theme === 'neon' ? 0 : 90,
          scale: theme === 'neon' ? 1 : 0.8,
        }}
        transition={transition}
        className="absolute"
      >
        <Moon className="h-5 w-5" />
      </motion.div>
    </motion.button>
  );
}
