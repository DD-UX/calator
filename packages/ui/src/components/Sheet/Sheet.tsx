'use client';

import type { PropsWithChildren } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { useEffect, useState } from 'react';

import { cn } from '../../lib/cn.ts';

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
 * PORTAL/THEME SOLUTION: Same as Dialog — defaults to the nearest `[data-theme]`
 * ancestor, works in both Storybook and the real app.
 */

export interface SheetProps extends PropsWithChildren {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function Sheet({ children, ...props }: SheetProps) {
  return <DialogPrimitive.Root {...props}>{children}</DialogPrimitive.Root>;
}

export const SheetTrigger = DialogPrimitive.Trigger;

const SIDE_TRANSLATE = {
  left: { enter: 'translate-x-0', exit: '-translate-x-full' },
  right: { enter: 'translate-x-0', exit: 'translate-x-full' },
  top: { enter: 'translate-y-0', exit: '-translate-y-full' },
  bottom: { enter: 'translate-y-0', exit: 'translate-y-full' },
} as const;

const SIDE_POSITION = {
  left: 'left-0 top-0 h-full w-full max-w-sm',
  right: 'right-0 top-0 h-full w-full max-w-sm',
  top: 'left-0 top-0 w-full max-h-[90vh]',
  bottom: 'bottom-0 left-0 w-full max-h-[90vh]',
} as const;

export interface SheetContentProps extends PropsWithChildren {
  className?: string;
  /**
   * The edge from which the sheet slides in.
   */
  side?: 'left' | 'right' | 'top' | 'bottom';
  /**
   * The container element to portal into. When not provided, defaults to the
   * nearest `[data-theme]` ancestor (for Storybook) or `document.body` (for
   * the app).
   */
  container?: HTMLElement | null;
}

/**
 * SheetContent — the sliding panel overlay.
 *
 * Enter/exit via Motion (opacity + translate). Under `prefers-reduced-motion`,
 * appears instantly. Uses Radix's `forceMount` with `AnimatePresence` to
 * animate the exit transition.
 */
export function SheetContent({
  className,
  side = 'right',
  container,
  children,
}: SheetContentProps) {
  const reducedMotion = useReducedMotion();
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (container !== undefined) {
      setPortalContainer(container);
    } else {
      const themed = document.querySelector('[data-theme]');
      setPortalContainer((themed as HTMLElement) || document.body);
    }
  }, [container]);

  const translateInitial =
    side === 'left'
      ? { x: '-100%', y: 0 }
      : side === 'right'
        ? { x: '100%', y: 0 }
        : side === 'top'
          ? { x: 0, y: '-100%' }
          : { x: 0, y: '100%' };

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
              'bg-surface fixed z-50 shadow-xl',
              'overflow-y-auto',
              'focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none',
              SIDE_POSITION[side],
              className,
            )}
            initial={
              reducedMotion ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, ...translateInitial }
            }
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={reducedMotion ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, ...translateInitial }}
            transition={
              reducedMotion ? { duration: 0 } : { duration: 0.3, ease: [0.32, 0.72, 0, 1] }
            }
          >
            {children}
          </motion.div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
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
