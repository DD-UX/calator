'use client';

import type { PropsWithChildren } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { DropdownMenu as DropdownMenuPrimitive, Slot } from 'radix-ui';

import type { OverlayOpenProps } from '../overlay/openState.tsx';
import { cn } from '../../lib/cn.ts';
import { DISABLED_CUSTOM } from '../../lib/disabled.ts';
import { useTapPreset } from '../motion/pressVariants.ts';
import { OverlayOpenProvider, useOverlayOpen, useOverlayOpenState } from '../overlay/openState.tsx';

/**
 * DropdownMenu — compound menu primitive.
 *
 * Compound API: DropdownMenu (root), DropdownMenuTrigger, DropdownMenuContent,
 * DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel.
 *
 * MOTION: Items use TAP preset (menu rows own their hover language). Content
 * animates in/out with opacity + small scale/translate; reduced motion → instant.
 *
 * ACCESSIBILITY: Radix handles arrow-key nav, Esc closes, focus returns to trigger.
 * Items have ≥40px hit height. Disabled items use DISABLED_CUSTOM.
 *
 * CONTENT: surface-raised, shadow-lg, rounded-2xl, portalled to body (data-theme
 * is on html, so tokens inherit), z-50.
 */

export interface DropdownMenuProps extends PropsWithChildren, OverlayOpenProps {}

export function DropdownMenu({ children, ...props }: DropdownMenuProps) {
  const openState = useOverlayOpenState(props);

  return (
    <OverlayOpenProvider open={openState.open}>
      {/*
       * NOT modal, which is Radix's default and is wrong for a menu.
       *
       * A modal menu marks everything outside its portal `aria-hidden` — in this app that
       * is the entire page, trigger included — and then leaves those elements focusable.
       * A screen-reader user tabbing out of the menu lands inside a subtree that has been
       * declared not to exist; axe calls it `aria-hidden-focus` and it is right to. Modal
       * also locks body scroll, which a dialog has earned and an account menu has not.
       *
       * Radix keeps everything a menu actually needs without it: arrow-key roving focus,
       * Esc to close, outside-click to dismiss, focus returned to the trigger.
       */}
      <DropdownMenuPrimitive.Root modal={false} {...openState}>
        {children}
      </DropdownMenuPrimitive.Root>
    </OverlayOpenProvider>
  );
}

export const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;

export interface DropdownMenuContentProps extends PropsWithChildren {
  className?: string;
  /**
   * Alignment relative to the trigger. Defaults to 'start'.
   */
  align?: 'start' | 'center' | 'end';
  /**
   * Offset from the trigger in pixels. Defaults to 4.
   */
  sideOffset?: number;
}

/**
 * DropdownMenuContent — the menu surface.
 *
 * Enter/exit via Motion (opacity + scale/translate). Under `prefers-reduced-motion`,
 * appears and leaves instantly.
 *
 * `forceMount` hands mount timing from Radix to `AnimatePresence`, and the
 * `open &&` gate is what `AnimatePresence` actually watches.
 */
const MotionDiv = motion.create('div');

export function DropdownMenuContent({
  className,
  align = 'start',
  sideOffset = 4,
  children,
}: DropdownMenuContentProps) {
  const reducedMotion = useReducedMotion();
  const open = useOverlayOpen();

  return (
    <AnimatePresence>
      {open && (
        <DropdownMenuPrimitive.Portal forceMount>
          <DropdownMenuPrimitive.Content align={align} sideOffset={sideOffset} asChild forceMount>
            <MotionDiv
              className={cn(
                'bg-surface-raised border-border z-50 min-w-48 overflow-hidden rounded-2xl border p-1 shadow-lg',
                'focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none',
                className,
              )}
              initial={
                reducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.96, y: -4 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                reducedMotion ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.96, y: -4 }
              }
              transition={reducedMotion ? { duration: 0 } : { duration: 0.15 }}
            >
              {children}
            </MotionDiv>
          </DropdownMenuPrimitive.Content>
        </DropdownMenuPrimitive.Portal>
      )}
    </AnimatePresence>
  );
}

export interface DropdownMenuItemProps extends PropsWithChildren {
  onSelect?: (event: Event) => void;
  disabled?: boolean;
  /**
   * Render the caller's element instead of our `div`, keeping the row styling and the
   * `menuitem` role. This is how a navigation row stays an `<a href>`.
   */
  asChild?: boolean;
  className?: string;
}

/**
 * DropdownMenuItem — renders as a motion.div via Radix asChild.
 *
 * TAP preset: menu rows own their hover language (hover → accent-soft), so only
 * tap compression, no hover scale.
 *
 * `asChild` swaps our `div` for a Slot, so a caller can pass a router `<Link>` and get a
 * row that is a REAL anchor — navigable with a middle click, openable in a new tab,
 * announced with its destination — while Radix still stamps `role="menuitem"` onto it
 * and keeps it in the arrow-key ring. The alternative, a `div` that calls `router.push`
 * from `onSelect`, looks identical and quietly deletes all of that. Same
 * `motion.create(Slot.Root)` construction as `Button` (see its note on why the unified
 * `radix-ui` package makes it `Slot.Root`), so a slotted row presses like a native one.
 */
const MotionSlot = motion.create(Slot.Root);

export function DropdownMenuItem({
  onSelect,
  disabled,
  asChild,
  className,
  children,
}: DropdownMenuItemProps) {
  const tapPreset = useTapPreset(disabled);
  const Component = asChild ? MotionSlot : MotionDiv;

  const itemProps: Record<string, unknown> = {};
  if (onSelect !== undefined) itemProps.onSelect = onSelect;
  if (disabled !== undefined) itemProps.disabled = disabled;

  return (
    <DropdownMenuPrimitive.Item {...itemProps} asChild>
      <Component
        className={cn(
          'text-ink relative flex min-h-10 cursor-pointer items-center rounded-lg px-3 py-2 text-sm transition-colors outline-none select-none',
          'hover:bg-accent-soft hover:text-ink',
          'focus-visible:bg-accent-soft focus-visible:text-ink',
          DISABLED_CUSTOM,
          className,
        )}
        {...tapPreset}
      >
        {children}
      </Component>
    </DropdownMenuPrimitive.Item>
  );
}

export interface DropdownMenuSeparatorProps {
  className?: string;
}

export function DropdownMenuSeparator({ className }: DropdownMenuSeparatorProps) {
  return <DropdownMenuPrimitive.Separator className={cn('bg-border -mx-1 my-1 h-px', className)} />;
}

export interface DropdownMenuLabelProps extends PropsWithChildren {
  className?: string;
}

export function DropdownMenuLabel({ className, children }: DropdownMenuLabelProps) {
  return (
    <DropdownMenuPrimitive.Label
      className={cn('text-ink-muted px-3 py-2 text-xs font-semibold', className)}
    >
      {children}
    </DropdownMenuPrimitive.Label>
  );
}
