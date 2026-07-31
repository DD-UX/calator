'use client';

// `useId` is a hook, and hooks do not run in the RSC graph. See Button.tsx for the full
// story of why an inherited boundary is not a declared one.
import { useId } from 'react';

import { cn } from '../../lib/cn.ts';
import { DISABLED_NATIVE } from '../../lib/disabled.ts';

/**
 * Input component — a labelled text input.
 *
 * ACCESSIBILITY-FIRST DESIGN:
 * This is a design-system component, so a label is NOT optional. Every input
 * must have either a visible `label` or an explicit `aria-label`. The type
 * enforces this via a discriminated union — a caller cannot ship an unlabelled
 * input, which would be a WCAG failure.
 *
 * ERROR AND HINT WIRING:
 * `error` renders as `role="alert"` helper text wired via `aria-describedby`
 * and sets `aria-invalid="true"` on the input. `hint` provides non-error
 * guidance, also wired via `aria-describedby`. Both IDs are generated via
 * React's `useId()` so multiple instances on the same page never collide.
 */

type InputPropsBase = Omit<
  React.ComponentPropsWithoutRef<'input'>,
  'id' | 'aria-label' | 'aria-describedby' | 'aria-invalid'
> & {
  error?: string;
  hint?: string;
  className?: string;
};

/**
 * The input must have either a visible label OR an explicit aria-label.
 * This discriminated union enforces that at the type level.
 */
type InputPropsType =
  | (InputPropsBase & { label: string; 'aria-label'?: never })
  | (InputPropsBase & { label?: never; 'aria-label': string });

export function Input({ label, error, hint, disabled, className, ...props }: InputPropsType) {
  const id = useId();
  const errorId = useId();
  const hintId = useId();

  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;

  return (
    /* `w-full min-w-0` is load-bearing, not cosmetic. A field is a THREE-element stack
       (label, control, helper text), so the element that participates in a parent's layout
       is this wrapper — never the `<input>`. As a flex child the wrapper defaults to
       `min-width: auto`, which floors it at the input's intrinsic width (~203px in every
       browser: the `size` attribute's default of 20 characters). Two fields side by side
       therefore demanded 203 + gap + 203 = 422px and blew a 375px viewport open by 104px,
       which is exactly what the mobile checkout did. `min-w-0` lets the wrapper shrink;
       `w-full` gives both fields the same flex basis so they shrink to equal halves rather
       than to whatever their labels and error text happen to measure. */
    <div className="flex w-full min-w-0 flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-ink text-sm font-medium">
          {label}
        </label>
      )}
      <input
        id={id}
        disabled={disabled}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={cn(
          // `w-full`: the wrapper owns the field's width (see above), so the control fills
          // it rather than sitting at its own intrinsic 20-character size inside a box that
          // has already been sized correctly.
          'border-border bg-surface text-ink h-10 w-full rounded-md border px-3 py-2 text-base',
          'placeholder:text-ink-muted',
          'focus-visible:ring-ring focus-visible:ring-offset-surface focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
          error && 'border-danger focus-visible:ring-danger',
          DISABLED_NATIVE,
          className,
        )}
        {...props}
      />
      {hint && !error && (
        <p id={hintId} className="text-ink-muted text-sm">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-danger text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
