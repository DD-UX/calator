'use client';

import type { PropsWithChildren } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { useEffect, useState } from 'react';

import { cn } from '../../lib/cn.ts';

/**
 * Dialog — a modal overlay built on Radix Dialog.
 *
 * Compound API: Dialog (root), DialogTrigger, DialogContent, DialogHeader,
 * DialogTitle, DialogDescription, DialogFooter, DialogClose.
 *
 * PORTAL/THEME SOLUTION:
 * Radix portals to `document.body` by default, which escapes Storybook's
 * `[data-theme]` wrapper. To fix this, DialogContent accepts an optional
 * `container` prop and defaults it to the nearest `[data-theme]` ancestor
 * (resolved at mount via `useEffect`). In a real Next.js app where `data-theme`
 * is on `<html>`, portalling to `body` is fine; in Storybook where the attribute
 * is on a wrapper div, we need to portal into that wrapper. The default resolution
 * works in both contexts: it finds the themed ancestor if one exists, otherwise
 * falls back to `document.body`.
 */

export interface DialogProps extends PropsWithChildren {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function Dialog({ children, ...props }: DialogProps) {
  return <DialogPrimitive.Root {...props}>{children}</DialogPrimitive.Root>;
}

export const DialogTrigger = DialogPrimitive.Trigger;

export interface DialogContentProps extends PropsWithChildren {
  className?: string;
  /**
   * The container element to portal into. When not provided, defaults to the
   * nearest `[data-theme]` ancestor (for Storybook) or `document.body` (for
   * the app). Provide an explicit container only when testing or in non-standard
   * contexts.
   */
  container?: HTMLElement | null;
}

/**
 * DialogContent — the modal overlay + content surface.
 *
 * Enter/exit via Motion (opacity + scale 0.96→1). Under `prefers-reduced-motion`,
 * appears instantly. Uses Radix's `forceMount` with `AnimatePresence` to animate
 * the exit transition.
 */
export function DialogContent({ className, container, children }: DialogContentProps) {
  const reducedMotion = useReducedMotion();
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (container !== undefined) {
      setPortalContainer(container);
    } else {
      // Find the nearest [data-theme] ancestor, or fall back to document.body
      const themed = document.querySelector('[data-theme]');
      setPortalContainer((themed as HTMLElement) || document.body);
    }
  }, [container]);

  return (
    <AnimatePresence>
      <DialogPrimitive.Portal container={portalContainer} forceMount>
        <DialogPrimitive.Overlay asChild forceMount>
          <motion.div
            className="bg-ink/50 fixed inset-0 z-50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.2 }}
          />
        </DialogPrimitive.Overlay>
        <DialogPrimitive.Content asChild forceMount>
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

export function DialogFooter({ className, children }: DialogFooterProps) {
  return (
    <div className={cn('flex flex-col-reverse gap-2 px-6 pb-6 sm:flex-row', className)}>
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
