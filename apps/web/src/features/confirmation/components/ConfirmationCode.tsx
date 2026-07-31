'use client';

import type { ConfirmationCodeType } from '@calator/schemas/booking';

/**
 * Renders the confirmation code with prominence — large, monospace-ish, easy to select and
 * read aloud.
 *
 * The code is `CAL-7F3K9Q`-shaped and deliberately speakable over a phone (see the comment
 * on `ConfirmationCodeSchema` in `packages/schemas/src/booking.ts` — the alphabet excludes
 * I, O, 0, and 1 to avoid "was that an O or a zero?" confusion).
 */

export interface ConfirmationCodeProps {
  code: ConfirmationCodeType;
}

export function ConfirmationCode({ code }: ConfirmationCodeProps) {
  return (
    <div className="bg-surface-page border-border-subtle rounded-lg border px-6 py-4">
      <code className="text-accent text-2xl font-semibold tracking-wider md:text-3xl">{code}</code>
    </div>
  );
}
