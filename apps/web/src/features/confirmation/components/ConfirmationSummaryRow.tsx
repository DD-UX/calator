'use client';

import type { ReactNode } from 'react';

import { FlexItem } from '@calator/ui/components/FlexItem';
import { cn } from '@calator/ui/lib/cn';

/**
 * A two-column summary row: label on the left, value on the right.
 *
 * Used for check-in/check-out dates, guest details, and price breakdowns — any key-value
 * pair in the confirmation summary.
 */

export interface ConfirmationSummaryRowProps {
  /**
   * `ReactNode`, not `string`: the subtotal line reads "3 nights × €120", and that €120
   * has to come from `MoneyText` like every other figure in the app. Typing this as a
   * string forced the one caller that needed money in a label to divide cents by 100 and
   * interpolate the float — which is exactly the escape hatch the render edge exists to
   * close.
   */
  label: ReactNode;
  value: ReactNode;
  labelClassName?: string;
  valueClassName?: string;
}

export function ConfirmationSummaryRow({
  label,
  value,
  labelClassName,
  valueClassName,
}: ConfirmationSummaryRowProps) {
  return (
    <FlexItem justify="between" gap="md">
      <span className={cn('text-ink-muted text-sm', labelClassName)}>{label}</span>
      <span className={cn('text-ink text-sm', valueClassName)}>{value}</span>
    </FlexItem>
  );
}
