'use client';

import type { ExternalToast } from 'sonner';
import { toast as sonnerToast, Toaster as SonnerToaster } from 'sonner';

import { cn } from '../../lib/cn.ts';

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
 *
 * ...which made the tokens REACHABLE but not APPLIED: for a while every toast
 * still rendered as a white slab with near-black text in both themes, because
 * `classNames` alone cannot win here. Sonner's own sheet paints the toast from
 * `[data-sonner-toast][data-styled='true']` — TWO attribute selectors, (0,2,0),
 * against a Tailwind utility's single class, (0,1,0). That is a specificity
 * loss, not a source-order one, so no amount of import ordering or `cn()`
 * merging would have changed a pixel; `bg-surface`, `border-border`,
 * `rounded-xl` and `shadow-lg` were simply inert. Hence `unstyled` below.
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
      // Sonner hardcodes a system font stack on the region. Inline, so it beats
      // that rule, and `inherit` rather than a face name so the toast speaks in
      // whatever the document is already set in.
      style={{ fontFamily: 'inherit' }}
      toastOptions={{
        /**
         * The whole point of this component.
         *
         * `unstyled` drops Sonner's 18 `[data-styled='true']` rules — the ones that
         * paint — and keeps the other ~100, which are the reason Sonner is a
         * dependency at all: stacking, the lift-on-hover transform, swipe-to-dismiss,
         * the enter/exit transitions, the `aria-live` region. Paint is ours, mechanics
         * are theirs, and neither side has to out-specify the other.
         *
         * The alternative was feeding tokens into `--normal-bg`/`--normal-text`/
         * `--normal-border` and leaving the sheet in charge. Rejected: it fixes the
         * three properties those variables happen to cover and leaves every OTHER
         * utility silently inert, so the next person to add `bg-accent` here gets
         * nothing and no error — the exact trap this component was already in. It
         * would also have needed `!` on the description, whose colour Sonner hardcodes
         * to `#3f3f3f` with no variable at all.
         *
         * The cost is that layout Sonner used to supply is now written out below.
         * That is the honest trade: a design system that cannot set a background on
         * its own toast is not styling the toast.
         */
        unstyled: true,
        classNames: {
          toast: cn(
            'bg-surface text-ink flex w-full items-center gap-3 rounded-xl border p-4 shadow-lg',
            // The edge colour is a VARIABLE, not a `border-*` utility, because Sonner
            // concatenates this string with the per-type one below and hands the result
            // to `className` — it never passes through `cn()`, so tailwind-merge is not
            // there to resolve `border-border` against `border-success`. Two equal-weight
            // utilities then settle it by Tailwind's emission order, and `border-border`
            // won: every toast came out with a plain edge and the type colour did
            // nothing. One declaration reading one variable cannot tie with itself.
            'border-[color:var(--cal-toast-edge,var(--cal-border))]',
            // `w-full` is load-bearing: the toast is absolutely positioned inside the
            // region, so with Sonner's `width: var(--width)` gone it would shrink-wrap
            // to its text and the stack would come out ragged.
            //
            // Collapsed toasts sit BEHIND the front one, offset by a few pixels. Their
            // content has to be hidden or it shows through as a smear of overlapping
            // text — Sonner did this from a `[data-styled]` rule, so it left with the
            // rest of them.
            'data-[expanded=false]:data-[front=false]:*:opacity-0',
          ),
          // Sonner's own DOM: `[data-content]` wraps title + description.
          content: 'flex min-w-0 flex-col gap-0.5',
          icon: 'flex size-4 shrink-0 items-center justify-center',
          // No colour here — it inherits `text-ink` from the toast, which is the pair
          // the contrast checks already cover.
          title: 'text-sm font-semibold',
          description: 'text-ink-muted text-sm',
          actionButton: cn(
            'bg-accent text-accent-contrast hover:bg-accent-hover ml-auto shrink-0 rounded-md px-3 py-1.5 text-xs font-medium',
          ),
          cancelButton: cn(
            'bg-surface-raised text-ink hover:bg-surface-sunken shrink-0 rounded-md px-3 py-1.5 text-xs font-medium',
          ),
          closeButton: cn(
            'bg-surface-raised text-ink-muted hover:text-ink border-border absolute top-0 left-0 flex size-5 items-center justify-center rounded-full border',
            // Sonner nudged it out over the corner with a transform variable; that
            // variable is still set, but the rule that consumed it was styled.
            '-translate-x-[35%] -translate-y-[35%]',
          ),
          /**
           * Semantic colour lands on the BORDER and the ICON, never on the body text.
           *
           * Tinting the whole toast is what the previous `text-success` did, and it put
           * a saturated hue on the one thing in the toast that has to be read — a
           * contrast risk in both themes for no gain, since the icon already says which
           * outcome this is. Sonner's icons draw in `currentColor`, so reaching them
           * needs the `[data-icon]` wrapper: it is one shared slot across all types, so
           * per-type colour cannot go through `classNames.icon`.
           */
          success: '[--cal-toast-edge:var(--cal-success)] [&_[data-icon]]:text-success',
          error: '[--cal-toast-edge:var(--cal-danger)] [&_[data-icon]]:text-danger',
          info: '[--cal-toast-edge:var(--cal-accent)] [&_[data-icon]]:text-accent',
          warning: '[--cal-toast-edge:var(--cal-warning)] [&_[data-icon]]:text-warning',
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
