'use client';

import type { ExternalToast } from 'sonner';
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
 * PORTAL/THEME: Sonner mounts its own region on `document.body` and exposes no
 * `container` prop — and it does not need one. `data-theme` sits on `<html>` in
 * both the app and Storybook, so the `--cal-*` tokens inherit to anything in the
 * document. This file used to carry an effect that relocated
 * `[data-sonner-toaster]` into a themed ancestor; theming the root deleted the
 * problem rather than the workaround.
 */

export interface ToasterProps {
  /**
   * The position of the toast region.
   */
  position?:
    'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'top-center' | 'bottom-center';
}

/**
 * Toaster — the toast region, mounted once by the app.
 *
 * Sonner handles the `aria-live` region, stacking, swipe-to-dismiss, and
 * hover-to-pause. We style it through `toastOptions.classNames` onto tokens.
 */
export function Toaster({ position = 'bottom-right' }: ToasterProps) {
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
