'use client';

// The directive is load-bearing, not decorative: this module calls `motion.create()` at
// module scope (below), a client-only call that throws the moment it is evaluated inside
// the RSC graph — before a single element renders. It was missing for a long time without
// symptom because every consumer was itself a client component, so the boundary was
// inherited from whoever imported it. The first SERVER component to reach for a button —
// `app/not-found.tsx`, which has no business being a client component — turned every 404
// in the app into a 500. A module that uses client features declares itself; it does not
// rely on its callers to have done it. `clientBoundary.test.ts` now holds that line.
import type { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Slot } from 'radix-ui';

import { cn } from '../../lib/cn.ts';
import { DISABLED_NATIVE } from '../../lib/disabled.ts';
import { usePressPreset } from '../motion/pressVariants.ts';

/**
 * Button component — the primary action primitive.
 *
 * VARIANTS:
 * - primary: accent fill, high-contrast text — the main action on any screen
 * - secondary: raised surface with border — supporting actions
 * - ghost: transparent with accent ink, tinted on hover — tertiary actions
 * - destructive: danger fill — the ONLY red-family button variant
 *
 * SIZES: sm, md, lg, plus an icon-only square size.
 *
 * LOADING BEHAVIOR:
 * When `loading` is true, the button sets `disabled` and `aria-busy`, AND keeps
 * its label visible. Swapping the label for a spinner changes the button's width
 * and shifts the layout — instead, the spinner appears in front of the label and
 * the button maintains its stable dimensions.
 *
 * REDUCED MOTION:
 * Under `prefers-reduced-motion`, the spinner does not rotate. A perpetually
 * spinning animation is a distraction for motion-sensitive users; a static icon
 * signals the same "in progress" state without the movement.
 */

const BUTTON_VARIANT = {
  primary: 'bg-accent text-accent-contrast hover:bg-accent-hover shadow-sm',
  secondary: 'bg-surface-raised text-ink border border-border hover:bg-surface-sunken shadow-sm',
  ghost: 'bg-transparent text-accent hover:bg-accent-soft',
  destructive: 'bg-danger text-accent-contrast hover:bg-danger/90 shadow-sm',
} as const;

const BUTTON_SIZE = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-base gap-2',
  lg: 'h-12 px-6 text-lg gap-2.5',
  icon: 'h-10 w-10',
} as const;

/**
 * Button props omit Motion's clashing handler names, and `style`.
 *
 * Because Motion's onDrag/onAnimationStart/etc. clash with React DOM handler types,
 * we must omit them from the native button props so TypeScript accepts the motion.*
 * element with both sets of handlers coexisting.
 *
 * `style` is omitted on purpose rather than to appease the compiler: `MotionStyle` is
 * not assignable from `CSSProperties` under `exactOptionalPropertyTypes`, and an inline
 * style prop on a token-only primitive is the hole through which hardcoded colors get
 * back in. Callers restyle through `className`, which `cn()` merges last.
 */
/**
 * `asChild` renders the caller's element instead of ours, keeping the styling and
 * dropping the extra `<button>` — the standard escape hatch for "a link that looks
 * like a button", which must stay an `<a>` so it is navigable, middle-clickable and
 * announced as a link.
 *
 * The unified `radix-ui` package re-exports the slot module as a NAMESPACE
 * (`export { reactSlot as Slot }`), so the component is `Slot.Root`; using `Slot`
 * directly hands JSX a module object and fails with "cannot be used as a JSX
 * component". Wrapping it in `motion.create` — rather than falling back to a plain
 * element — is what keeps the press animation working in the `asChild` case, so a
 * button and a button-shaped link feel identical under the pointer.
 */
const MotionSlot = motion.create(Slot.Root);

type ButtonPropsType = Omit<
  React.ComponentPropsWithoutRef<'button'>,
  | 'style'
  | 'onAnimationStart'
  | 'onAnimationEnd'
  | 'onAnimationIteration'
  | 'onDrag'
  | 'onDragStart'
  | 'onDragEnd'
  | 'onDragEnter'
  | 'onDragExit'
  | 'onDragLeave'
  | 'onDragOver'
  | 'onDrop'
> & {
  variant?: keyof typeof BUTTON_VARIANT;
  size?: keyof typeof BUTTON_SIZE;
  loading?: boolean;
  asChild?: boolean;
  children: ReactNode;
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  asChild = false,
  disabled,
  className,
  children,
  ...props
}: ButtonPropsType) {
  const reducedMotion = useReducedMotion();
  const pressPreset = usePressPreset(disabled || loading);
  const Component = asChild ? MotionSlot : motion.button;

  return (
    <Component
      type={asChild ? undefined : 'button'}
      disabled={disabled || loading}
      aria-busy={loading ? 'true' : undefined}
      className={cn(
        'inline-flex items-center justify-center rounded-lg font-medium transition-colors',
        'focus-visible:ring-ring focus-visible:ring-offset-surface focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
        BUTTON_VARIANT[variant],
        BUTTON_SIZE[size],
        DISABLED_NATIVE,
        className,
      )}
      {...pressPreset}
      {...props}
    >
      {loading && (
        <Loader2
          className={cn('h-4 w-4', reducedMotion ? '' : 'animate-spin')}
          aria-hidden="true"
        />
      )}
      {/*
        `Slottable` marks which child is the element Slot should merge INTO. Without it,
        `asChild` + `loading` throws "Slot failed to slot onto its children": Slot needs a
        single element child, and the spinner makes two. Slottable tells it the spinner is
        cargo to be carried inside the caller's element, and `children` is the element.

        Outside a Slot — the ordinary `motion.button` branch — Slottable renders its
        children unchanged, so this is not a conditional and there is no second code path
        to keep in sync.
      */}
      <Slot.Slottable>{children}</Slot.Slottable>
    </Component>
  );
}
