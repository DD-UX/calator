'use client';

import type { PropsWithChildren } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Dialog as DialogPrimitive } from 'radix-ui';

import type { OverlayOpenProps } from '../overlay/openState.tsx';
import { cn } from '../../lib/cn.ts';
import { OverlayOpenProvider, useOverlayOpen, useOverlayOpenState } from '../overlay/openState.tsx';

/**
 * Dialog — a modal overlay built on Radix Dialog.
 *
 * Compound API: Dialog (root), DialogTrigger, DialogContent, DialogHeader,
 * DialogTitle, DialogDescription, DialogFooter, DialogClose.
 *
 * Open state is resolved by the root and republished on a context so that
 * `AnimatePresence` can gate the portal on it — see `../overlay/openState.tsx`
 * for why that indirection is load-bearing rather than ceremony.
 *
 * The portal target is Radix's default, `document.body`, and that is deliberate:
 * `data-theme` lives on `<html>` in both the app and Storybook, so anything in
 * the document inherits the `--cal-*` tokens no matter where in it the node
 * lands. A dialog does not need to hunt for a themed ancestor to be themed.
 */

export interface DialogProps extends PropsWithChildren, OverlayOpenProps {}

export function Dialog({ children, ...props }: DialogProps) {
  const openState = useOverlayOpenState(props);

  return (
    <OverlayOpenProvider open={openState.open}>
      <DialogPrimitive.Root {...openState}>{children}</DialogPrimitive.Root>
    </OverlayOpenProvider>
  );
}

export const DialogTrigger = DialogPrimitive.Trigger;

export interface DialogContentProps extends PropsWithChildren {
  className?: string;
  /**
   * Runs when the focus trap lets go, which is the only moment a consumer can decide
   * where focus lands next.
   *
   * Forwarded rather than swallowed because this surface's mount timing belongs to
   * `AnimatePresence` (see below), and the default restore was measured putting focus on
   * `<body>` — a keyboard visitor closing a dialog was returned to the top of the
   * document instead of the control they opened it from. Calling `preventDefault()` on
   * the event and focusing something by hand is the sanctioned fix, and it cannot be
   * done from outside: focusing the element any earlier is undone by the trap, which is
   * still mounted for the length of the exit animation.
   */
  onCloseAutoFocus?: (event: Event) => void;
}

/**
 * DialogContent — the modal overlay + content surface.
 *
 * Enter/exit via Motion (opacity + scale 0.96→1). Under `prefers-reduced-motion`,
 * appears and leaves instantly.
 *
 * The backdrop is `bg-overlay/50`, NOT `bg-ink/50`. `--cal-ink` is the text colour, so
 * a wash of it reads as a dark scrim in classic by luck and paints a near-white sheet
 * over the page in neon — a modal that brightens a night-mode app instead of dimming it.
 * `--cal-overlay` is dark in both themes for exactly this reason.
 *
 * `forceMount` hands mount timing from Radix to `AnimatePresence`, and the
 * `open &&` gate is what `AnimatePresence` actually watches — without it the
 * subtree is permanently present, so nothing ever animates out and a closed
 * dialog keeps a full-screen overlay over the page.
 *
 * THE SURFACE HAS NO PADDING. `DialogHeader` and `DialogFooter` carry their own,
 * and a body block between them owns its `px-6`. That is what lets the gallery
 * lightbox bleed an image to the corners without fighting a gutter it never
 * asked for. Passing `p-6` here does not centralize the gutter — it stacks on
 * top of the header's and the footer's and leaves the body behind.
 */
export function DialogContent({ className, children, onCloseAutoFocus }: DialogContentProps) {
  const reducedMotion = useReducedMotion();
  const open = useOverlayOpen();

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
          <DialogPrimitive.Content asChild forceMount onCloseAutoFocus={onCloseAutoFocus}>
            <motion.div
              className={cn(
                'bg-surface fixed top-1/2 left-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl shadow-xl',
                'max-h-[90vh] overflow-y-auto',
                'focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
                className,
              )}
              initial={reducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.96 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.2 }}
            >
              {children}
            </motion.div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      )}
    </AnimatePresence>
  );
}

export interface DialogHeaderProps extends PropsWithChildren {
  className?: string;
}

export function DialogHeader({ className, children }: DialogHeaderProps) {
  return <div className={cn('flex flex-col gap-2 px-6 pt-6', className)}>{children}</div>;
}

export interface DialogTitleProps extends PropsWithChildren {
  className?: string;
}

/**
 * DialogTitle — the required accessible title.
 *
 * Radix requires a title for a11y and warns loudly if it is missing. The tag
 * is `<h2>` (not `<h1>`, which is reserved for the brand per AGENTS.md).
 */
export function DialogTitle({ className, children }: DialogTitleProps) {
  return (
    <DialogPrimitive.Title asChild>
      <h2 className={cn('text-ink text-2xl font-semibold', className)}>{children}</h2>
    </DialogPrimitive.Title>
  );
}

export interface DialogDescriptionProps extends PropsWithChildren {
  className?: string;
}

export function DialogDescription({ className, children }: DialogDescriptionProps) {
  return (
    <DialogPrimitive.Description asChild>
      <p className={cn('text-ink-muted text-sm', className)}>{children}</p>
    </DialogPrimitive.Description>
  );
}

export interface DialogFooterProps extends PropsWithChildren {
  className?: string;
}

/**
 * DialogFooter — the action row.
 *
 * The padding lives HERE, not on `DialogContent`, and the same is true of
 * `DialogHeader`: the surface is padding-free so a gallery lightbox can bleed an
 * image to its corners while a form still gets a 24px gutter. The consequence is a
 * contract consumers must honour — a body block between header and footer owns its
 * own `px-6`, and adding `p-6` to `DialogContent` does not centralize the gutter, it
 * doubles the header's and the footer's while leaving the body on 24.
 *
 * `sm:justify-end` because a modal's actions belong on the trailing edge, where a
 * pointer already is after reading the content and where every other dialog in the
 * world puts them. It is scoped to `sm:` on purpose: below that the row becomes
 * `flex-col-reverse` full-width buttons, and justification along a cross-stacked
 * column is meaningless — the primary action's prominence there comes from being on
 * top, which the reversal already gives it.
 */
export function DialogFooter({ className, children }: DialogFooterProps) {
  return (
    <div
      className={cn('flex flex-col-reverse gap-2 px-6 pb-6 sm:flex-row sm:justify-end', className)}
    >
      {children}
    </div>
  );
}

export interface DialogCloseProps extends PropsWithChildren {
  className?: string;
  /**
   * Accessible label for the close button. Required when the button contains
   * only an icon (the most common case), otherwise axe will flag it.
   */
  'aria-label'?: string;
}

/**
 * DialogClose — a visible close button.
 *
 * Icon-only buttons MUST have an accessible name via `aria-label`, otherwise
 * axe flags them. The default `aria-label` is "Close dialog", but consumers
 * can override it for context-specific labels.
 */
export function DialogClose({ className, children, 'aria-label': ariaLabel }: DialogCloseProps) {
  return (
    <DialogPrimitive.Close
      className={cn(
        'text-ink-muted hover:text-ink absolute top-4 right-4 rounded-md p-2',
        'focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none',
        'disabled:pointer-events-none disabled:opacity-50',
        className,
      )}
      aria-label={ariaLabel || 'Close dialog'}
    >
      {children || <X className="h-5 w-5" />}
    </DialogPrimitive.Close>
  );
}
