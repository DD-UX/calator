'use client';

import { AlertTriangle } from 'lucide-react';

import { ApiError } from '@calator/sdk/errors';
import { Button } from '@calator/ui/components/Button';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { cn } from '@calator/ui/lib/cn';

import type { HeadingLevelType } from '~/features/common/constants/heading-level.constants.ts';
import {
  DEFAULT_HEADING_LEVEL,
  HEADING_LEVEL,
} from '~/features/common/constants/heading-level.constants.ts';

/**
 * "Something went wrong" — said specifically, with a way out.
 *
 * Error states are part of every screen's definition of done, WITH retry and a suggested
 * fix where one exists (AGENTS.md). The suggested fix is what `messageForError` is for:
 * the SDK throws a typed `ApiError` carrying status and code, so 404, 409 and 422 can be
 * told apart and each given the sentence that actually helps. A single "something went
 * wrong" for all three is the shrug this component exists to avoid.
 *
 * `role="alert"` here, not `status`: this DID interrupt what the user asked for.
 */

/**
 * Status → the sentence a person can act on.
 *
 * A lookup rather than a ternary chain, and exported so the checkout page can reuse the
 * 409 wording in its inline error without the two drifting apart.
 */
export const ERROR_MESSAGE_BY_STATUS: Record<number, string> = {
  400: 'Some of that did not look right. Check the details and try again.',
  401: 'Enter the demo account to do that.',
  404: 'We could not find that. It may have been removed.',
  409: 'Those dates were just taken. Pick another range.',
  422: 'That request could not be processed as written.',
  429: 'Too many requests in a row. Give it a moment.',
};

export function messageForError(error: unknown): string {
  if (error instanceof ApiError) {
    const known = ERROR_MESSAGE_BY_STATUS[error.status];

    if (known) return known;

    // A 0 status is the SDK's network wrapper, not a server answer — and "check your
    // connection" is the only useful thing to say about it.
    if (error.status === 0) return 'We could not reach the server. Check your connection.';
    if (error.status >= 500) return 'The server had a problem. This is on us — try again.';
  }

  return 'Something went wrong. Try again.';
}

export interface StateErrorProps {
  error: unknown;
  /** Absent means unrecoverable; present renders the retry button. */
  onRetry?: () => void;
  title?: string;
  /**
   * How deep this block sits. `2` replaces a page, `3` is a section of one, `4` a
   * subsection — see `heading-level.constants.ts` for why the default is the shallow one.
   */
  level?: HeadingLevelType;
  className?: string;
}

export function StateError({
  error,
  onRetry,
  title = 'That did not load',
  level = DEFAULT_HEADING_LEVEL,
  className,
}: StateErrorProps) {
  const Heading = HEADING_LEVEL[level];

  return (
    <FlexItem
      role="alert"
      direction="col"
      align="center"
      justify="center"
      gap="sm"
      className={cn('px-6 py-16 text-center', className)}
    >
      <AlertTriangle className="text-danger mb-1 size-8" strokeWidth={1.5} aria-hidden="true" />
      <Heading className="text-ink text-lg font-semibold">{title}</Heading>
      <p className="text-ink-muted max-w-prose text-sm">{messageForError(error)}</p>
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry} className="mt-3">
          Try again
        </Button>
      ) : null}
    </FlexItem>
  );
}
