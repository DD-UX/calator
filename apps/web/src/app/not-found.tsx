import { Compass } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@calator/ui/components/Button';
import { FlexItem } from '@calator/ui/components/FlexItem';

import { StateEmpty } from '~/features/common/components/StateEmpty.tsx';
import { ROUTES } from '~/features/common/constants/routes.constants.ts';

/**
 * The 404 for URLs that match nothing at all.
 *
 * It renders inside the ROOT layout, which has no header — the same place the welcome
 * gate lives — so it carries the brand mark itself. Without it a mistyped URL lands on an
 * unbranded box that could belong to any site, which is the moment a visitor decides the
 * link was dead rather than mistyped.
 *
 * `StateEmpty`, not `StateError`: nothing broke. A URL that does not exist is a result,
 * and `StateEmpty`'s `role="status"` says exactly that — where `role="alert"` would
 * interrupt a screen-reader user to report a non-event.
 *
 * This file deliberately exports no `metadata`. Next only reads the export from `layout`
 * and `page` files, so a `title` here would be silently dropped; the root layout's
 * default title is what a mistyped URL gets, and that is correct.
 *
 * The way out points at `/stays` rather than `/`. A visitor without the session cookie is
 * redirected to the gate by the `(app)` layout anyway, so one link serves both cases and
 * neither is a dead end.
 */
export default function NotFound() {
  return (
    <FlexItem
      direction="col"
      align="center"
      justify="center"
      gap="sm"
      className="bg-surface-page min-h-dvh px-6 text-center"
    >
      <h1 lang="ro" className="font-display text-ink text-3xl">
        Călător
      </h1>

      <StateEmpty
        title="That page does not exist"
        description="The link may be out of date, or the address may have a typo. Every stay is still where you left it."
        icon={<Compass className="size-8" strokeWidth={1.5} aria-hidden="true" />}
        action={
          <Button asChild>
            <Link href={ROUTES.stays}>Browse stays</Link>
          </Button>
        }
        className="pt-6 pb-0"
      />
    </FlexItem>
  );
}
