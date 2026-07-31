import type { PropsWithChildren, ReactNode } from 'react';

import { FlexItem } from '@calator/ui/components/FlexItem';

/**
 * The inline "that did not work" box, used by all three of checkout's failure outcomes.
 *
 * Extracted rather than copy-pasted three times: the surface, border and role were
 * repeated verbatim for the decline, the conflict and the generic failure, which is
 * exactly the "4+ classes in 3+ places" the kit rules say to pull out. It also means the
 * three outcomes cannot drift into looking like three different severities.
 *
 * `role="alert"` because each of these interrupts something the traveller asked for; the
 * box appears after a submit, so it must announce itself rather than wait to be found.
 *
 * Not `StateError`: that one replaces a whole region and offers a retry of the same
 * request. These sit alongside a form that is still filled in and still usable.
 */

export interface CheckoutErrorNoticeProps extends PropsWithChildren {
  title: string;
  /** The way out, when there is one — a decline is retried here, a conflict is not. */
  action?: ReactNode;
}

export function CheckoutErrorNotice({ title, action, children }: CheckoutErrorNoticeProps) {
  return (
    <FlexItem
      role="alert"
      direction="col"
      gap="sm"
      className="border-danger/40 bg-danger/10 rounded-lg border p-4"
    >
      <p className="text-danger font-semibold">{title}</p>
      <p className="text-ink text-sm">{children}</p>
      {action}
    </FlexItem>
  );
}
