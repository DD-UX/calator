'use client';

import type { PropsWithChildren } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Dialog as DialogPrimitive } from 'radix-ui';

import type { OverlayOpenProps } from '../overlay/openState.tsx';
import { cn } from '../../lib/cn.ts';
import { OverlayOpenProvider, useOverlayOpen, useOverlayOpenState } from '../overlay/openState.tsx';

/**
 * Sheet — a panel sliding in from an edge, built on Radix Dialog.
 *
 * The mobile/side variant of Dialog. Compound API mirrors Dialog: Sheet (root),
 * SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetDescription,
 * SheetFooter, SheetClose.
 *
 * Enter/exit is opacity + translate (transform, not width/height). This is
 * what the filters panel and mobile nav will use, so it must be usable at
 * mobile widths and must scroll internally when content is taller than the
 * viewport.
 *
 * Portalling is Radix's default (`document.body`) for the same reason as Dialog:
 * `data-theme` sits on `<html>`, so tokens reach anything in the document.
 */

export interface SheetProps extends PropsWithChildren, OverlayOpenProps {}

export function Sheet({ children, ...props }: SheetProps) {
  const openState = useOverlayOpenState(props);

  return (
    <OverlayOpenProvider open={openState.open}>
      <DialogPrimitive.Root {...openState}>{children}</DialogPrimitive.Root>
    </OverlayOpenProvider>
  );
}

export const SheetTrigger = DialogPrimitive.Trigger;

const SIDE_POSITION = {
  left: 'left-0 top-0 h-full w-full max-w-sm',
  right: 'right-0 top-0 h-full w-full max-w-sm',
  top: 'left-0 top-0 w-full max-h-[90vh]',
  bottom: 'bottom-0 left-0 w-full max-h-[90vh]',
} as const;

/**
 * Where the panel sits when it is off screen — the value Motion animates from on
 * enter and back to on exit.
 *
 * Percentages of the element's own size, so a sheet is fully clear of the edge
 * whatever its width; and `x`/`y` (transform) rather than `left`/`top`, because
 * animating layout properties is what makes a slide-in janky.
 */
const SIDE_OFFSCREEN = {
  left: { x: '-100%', y: 0 },
  right: { x: '100%', y: 0 },
  top: { x: 0, y: '-100%' },
  bottom: { x: 0, y: '100%' },
} as const;

const ON_SCREEN = { opacity: 1, x: 0, y: 0 } as const;

export interface SheetContentProps extends PropsWithChildren {
  className?: string;
  /**
   * The edge from which the sheet slides in.
   */
  side?: keyof typeof SIDE_POSITION;
}

/**
 * SheetContent — the sliding panel overlay.
 *
 * Enter/exit via Motion (opacity + translate). Under `prefers-reduced-motion`,
 * appears and leaves instantly.
 *
 * The backdrop is `bg-overlay/50`, matching `Dialog` — see `--cal-overlay` in
 * `theme.css`. It is NOT `bg-ink/50`: `--cal-ink` is the text colour, so a wash of
 * it darkens the page in classic and BRIGHTENS it in neon, which is the opposite of
 * what a backdrop is for.
 *
 * `forceMount` hands mount timing from Radix to `AnimatePresence`, and the
 * `open &&` gate is what `AnimatePresence` actually watches — without it the
 * subtree is permanently present, so nothing ever animates out and a closed
 * sheet keeps a full-screen overlay over the page.
 */
export function SheetContent({ className, side = 'right', children }: SheetContentProps) {
  const reducedMotion = useReducedMotion();
  const open = useOverlayOpen();
  const offScreen = { opacity: 0, ...SIDE_OFFSCREEN[side] };

  return (
    <AnimatePresence>
      {open && (
        <DialogPrimitive.Portal forceMount>
          <DialogPrimitive.Overlay asChild forceMount>
            <motion.div
              className="bg-overlay/50 fixed inset-0 z-50 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.2 }}
            />
          </DialogPrimitive.Overlay>
          <DialogPrimitive.Content asChild forceMount>
            <motion.div
              className={cn(
                'bg-surface fixed z-50 shadow-xl',
                'overflow-y-auto',
                'focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none',
                SIDE_POSITION[side],
                className,
              )}
              initial={reducedMotion ? ON_SCREEN : offScreen}
              animate={ON_SCREEN}
              exit={reducedMotion ? ON_SCREEN : offScreen}
              transition={
                reducedMotion ? { duration: 0 } : { duration: 0.3, ease: [0.32, 0.72, 0, 1] }
              }
            >
              {children}
            </motion.div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      )}
    </AnimatePresence>
  );
}

export interface SheetHeaderProps extends PropsWithChildren {
  className?: string;
}

export function SheetHeader({ className, children }: SheetHeaderProps) {
  return <div className={cn('flex flex-col gap-2 px-6 pt-6', className)}>{children}</div>;
}

export interface SheetTitleProps extends PropsWithChildren {
  className?: string;
}

/**
 * SheetTitle — the required accessible title.
 *
 * Radix requires a title for a11y. The tag is `<h2>` (not `<h1>`, which is
 * reserved for the brand per AGENTS.md).
 */
export function SheetTitle({ className, children }: SheetTitleProps) {
  return (
    <DialogPrimitive.Title asChild>
      <h2 className={cn('text-ink text-2xl font-semibold', className)}>{children}</h2>
    </DialogPrimitive.Title>
  );
}

export interface SheetDescriptionProps extends PropsWithChildren {
  className?: string;
}

export function SheetDescription({ className, children }: SheetDescriptionProps) {
  return (
    <DialogPrimitive.Description asChild>
      <p className={cn('text-ink-muted text-sm', className)}>{children}</p>
    </DialogPrimitive.Description>
  );
}

export interface SheetFooterProps extends PropsWithChildren {
  className?: string;
}

export function SheetFooter({ className, children }: SheetFooterProps) {
  return (
    <div className={cn('flex flex-col-reverse gap-2 px-6 pb-6 sm:flex-row', className)}>
      {children}
    </div>
  );
}

export interface SheetCloseProps extends PropsWithChildren {
  className?: string;
  /**
   * Accessible label for the close button. Required when the button contains
   * only an icon (the most common case), otherwise axe will flag it.
   */
  'aria-label'?: string;
}

/**
 * SheetClose — a visible close button.
 *
 * Icon-only buttons MUST have an accessible name via `aria-label`, otherwise
 * axe flags them. The default `aria-label` is "Close", but consumers can
 * override it for context-specific labels.
 */
export function SheetClose({ className, children, 'aria-label': ariaLabel }: SheetCloseProps) {
  return (
    <DialogPrimitive.Close
      className={cn(
        'text-ink-muted hover:text-ink absolute top-4 right-4 rounded-md p-2',
        'focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none',
        'disabled:pointer-events-none disabled:opacity-50',
        className,
      )}
      aria-label={ariaLabel || 'Close'}
    >
      {children || <X className="h-5 w-5" />}
    </DialogPrimitive.Close>
  );
}
