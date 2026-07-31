import { Compass } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@calator/ui/components/Button';

import { StateEmpty } from '~/features/common/components/StateEmpty.tsx';
import { ROUTES } from '~/features/common/constants/routes.constants.ts';

/**
 * The 404 for a URL that IS a route but names something that is not there — an unknown
 * slug on `/stays/[slug]`, a confirmation code that belongs to nobody.
 *
 * It exists as a second file rather than letting the root 404 handle these, because
 * Next resolves `notFound()` to the nearest boundary: putting one here keeps the header,
 * the theme toggle and the user menu on screen. Someone who mistyped a slug is mid-session
 * and should stay mid-session — dropping them onto the chromeless root 404 would make a
 * bad link feel like being logged out.
 *
 * The copy is narrower than the root's for the same reason: the visitor is inside the app,
 * so the thing that is missing is a stay or a booking, not "a page".
 */
export default function AppNotFound() {
  return (
    <StateEmpty
      title="We could not find that"
      description="This stay or booking may have been removed, or the address may have a typo."
      icon={<Compass className="size-8" strokeWidth={1.5} aria-hidden="true" />}
      action={
        <Button asChild>
          <Link href={ROUTES.stays}>Back to search</Link>
        </Button>
      }
    />
  );
}
