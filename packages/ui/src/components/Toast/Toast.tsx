'use client';

import type { ExternalToast } from 'sonner';
import { useEffect, useState } from 'react';
import { toast as sonnerToast, Toaster as SonnerToaster } from 'sonner';

/**
 * Toast — notifications built on Sonner.
 *
 * Exports a `Toaster` component (the region, mounted once by the app) restyled
 * through `toastOptions.classNames` onto tokens, plus a thin typed `toast`
 * wrapper exposing exactly the outcomes this app needs: `success`, `error`,
 * `info`.
 *
 * Sonner already owns the `aria-live` region, stacking, swipe-to-dismiss, and
 * hover-to-pause. We do not reimplement any of it — that is why it is a
 * dependency. A design system that forwards everything is not a design system,
 * so we expose only the operations the app requires.
 *
 * PORTAL/THEME SOLUTION: Same as Dialog and Sheet — defaults to the nearest
 * `[data-theme]` ancestor.
 */

export interface ToasterProps {
  /**
   * The position of the toast region.
   */
  position?:
    'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'top-center' | 'bottom-center';
  /**
   * The container element to portal into. When not provided, defaults to the
   * nearest `[data-theme]` ancestor (for Storybook) or `document.body` (for
   * the app).
   */
  container?: HTMLElement | null;
}

/**
 * Toaster — the toast region, mounted once by the app.
 *
 * Sonner handles the `aria-live` region, stacking, swipe-to-dismiss, and
 * hover-to-pause. We style it through `toastOptions.classNames` onto tokens.
 */
export function Toaster({ position = 'bottom-right', container }: ToasterProps) {
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (container !== undefined) {
      setPortalContainer(container);
    } else {
      const themed = document.querySelector('[data-theme]');
      setPortalContainer((themed as HTMLElement) || document.body);
    }
  }, [container]);

  // Sonner's container prop is not exposed in the public API, so we append
  // to the themed ancestor via a side effect instead
  useEffect(() => {
    if (portalContainer) {
      const toasterElement = document.querySelector('[data-sonner-toaster]');
      if (toasterElement && toasterElement.parentElement !== portalContainer) {
        portalContainer.appendChild(toasterElement);
      }
    }
  }, [portalContainer]);

  return (
    <SonnerToaster
      position={position}
      toastOptions={{
        classNames: {
          toast: 'bg-surface border-border rounded-xl border shadow-lg',
          title: 'text-ink text-sm font-semibold',
          description: 'text-ink-muted text-sm',
          actionButton:
            'bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-3 py-2 text-sm',
          cancelButton:
            'bg-surface-raised text-ink hover:bg-surface-sunken rounded-md px-3 py-2 text-sm',
          closeButton: 'bg-surface-raised text-ink-muted hover:text-ink rounded-md',
          success: 'border-success text-success',
          error: 'border-danger text-danger',
          info: 'border-accent text-accent',
          warning: 'border-warning text-warning',
        },
      }}
    />
  );
}

/**
 * Toast API — typed wrappers for the outcomes this app needs.
 *
 * Exposes: `toast.success`, `toast.error`, `toast.info`. NO general-purpose
 * `toast()` — force callers to categorize their notifications.
 */

function success(message: string, options?: ExternalToast) {
  return sonnerToast.success(message, options);
}

function error(message: string, options?: ExternalToast) {
  return sonnerToast.error(message, options);
}

function info(message: string, options?: ExternalToast) {
  return sonnerToast.info(message, options);
}

export const toast = {
  success,
  error,
  info,
};
