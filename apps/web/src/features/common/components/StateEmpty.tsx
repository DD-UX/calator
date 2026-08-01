import type { ReactNode } from 'react';

import { FlexItem } from '@calator/ui/components/FlexItem';
import { cn } from '@calator/ui/lib/cn';

import type { HeadingLevelType } from '~/features/common/constants/heading-level.constants.ts';
import {
  DEFAULT_HEADING_LEVEL,
  HEADING_LEVEL,
} from '~/features/common/constants/heading-level.constants.ts';

/**
 * "There is nothing here" — said usefully.
 *
 * An empty state is part of every screen's definition of done (AGENTS.md), and the thing
 * that makes it useful rather than a shrug is `action`: a suggested fix where one exists.
 * No favourites yet → browse stays. No search results → clear the filters. An empty state
 * with no way forward is a dead end the user has to back out of.
 *
 * `role="status"` because arriving at "no results" after a search is a RESULT, and a
 * screen-reader user who submitted a filter needs to be told that. It is `status` and not
 * `alert`: nothing went wrong, so nothing should interrupt.
 */

export interface StateEmptyProps {
  title: string;
  description?: string;
  /** The way out. A `<Button>`, usually — the reason this is not a dead end. */
  action?: ReactNode;
  icon?: ReactNode;
  /**
   * How deep this block sits. `2` replaces a page, `3` is a section of one, `4` a
   * subsection — see `heading-level.constants.ts` for why the default is the shallow one.
   */
  level?: HeadingLevelType;
  className?: string;
}

export function StateEmpty({
  title,
  description,
  action,
  icon,
  level = DEFAULT_HEADING_LEVEL,
  className,
}: StateEmptyProps) {
  const Heading = HEADING_LEVEL[level];

  return (
    <FlexItem
      role="status"
      direction="col"
      align="center"
      justify="center"
      gap="sm"
      className={cn('px-6 py-16 text-center', className)}
    >
      {icon ? <div className="text-ink-subtle mb-1">{icon}</div> : null}
      <Heading className="text-ink text-lg font-semibold">{title}</Heading>
      {description ? <p className="text-ink-muted max-w-prose text-sm">{description}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </FlexItem>
  );
}
