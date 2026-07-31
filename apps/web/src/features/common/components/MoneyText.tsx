import type { HTMLAttributes } from 'react';

import { CURRENCY } from '@calator/schemas/constants';
import { formatMoney } from '@calator/schemas/money';

/**
 * The render edge for money — the one place cents become text.
 *
 * Money is integer cents through storage, transport and arithmetic (AGENTS.md). This
 * component exists so that rule has somewhere to stop: everything upstream passes
 * integers around, and formatting happens once, here, where it can be tested once.
 *
 * It renders a `<span>` rather than returning a string so the value can be marked up —
 * `€120` and `€120 total` are different claims, and the suffix is part of the sentence
 * a screen reader reads.
 */

export interface MoneyTextProps extends HTMLAttributes<HTMLSpanElement> {
  cents: number;
  currency?: string;
  /** e.g. `night` renders `€120 / night`. */
  per?: string;
}

export function MoneyText({
  cents,
  currency = CURRENCY,
  per,
  className,
  ...props
}: MoneyTextProps) {
  return (
    <span className={className} {...props}>
      {formatMoney(cents, currency)}
      {per ? <span className="text-ink-muted font-normal"> / {per}</span> : null}
    </span>
  );
}
