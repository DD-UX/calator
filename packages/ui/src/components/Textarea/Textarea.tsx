'use client';

import { useId } from 'react';

import { cn } from '../../lib/cn.ts';
import { DISABLED_NATIVE } from '../../lib/disabled.ts';

/**
 * Textarea component — a labelled multiline text input.
 *
 * Styled as the sibling of Input, matching it token-for-token: border, radius,
 * focus ring, placeholder ink, and invalid treatment.
 *
 * Differences from Input: min-h instead of fixed h, resize-y, default rows.
 *
 * ACCESSIBILITY-FIRST DESIGN:
 * Every textarea must have either a visible `label` or an explicit `aria-label`.
 * The type enforces this via a discriminated union.
 *
 * ERROR AND HINT WIRING:
 * `error` renders as `role="alert"` helper text wired via `aria-describedby`
 * and sets `aria-invalid="true"`. `hint` provides non-error guidance, also
 * wired via `aria-describedby`.
 */

type TextareaPropsBase = Omit<
  React.ComponentPropsWithoutRef<'textarea'>,
  'id' | 'aria-label' | 'aria-describedby' | 'aria-invalid'
> & {
  error?: string;
  hint?: string;
  className?: string;
};

/**
 * The textarea must have either a visible label OR an explicit aria-label.
 */
type TextareaPropsType =
  | (TextareaPropsBase & { label: string; 'aria-label'?: never })
  | (TextareaPropsBase & { label?: never; 'aria-label': string });

export function Textarea({
  label,
  error,
  hint,
  disabled,
  rows = 4,
  className,
  ...props
}: TextareaPropsType) {
  const id = useId();
  const errorId = useId();
  const hintId = useId();

  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="flex w-full min-w-0 flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-ink text-sm font-medium">
          {label}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        disabled={disabled}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={cn(
          'border-border bg-surface text-ink min-h-20 w-full resize-y rounded-md border px-3 py-2 text-base',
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
