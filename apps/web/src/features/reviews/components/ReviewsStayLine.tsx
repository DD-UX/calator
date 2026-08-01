import Link from 'next/link';

import type { StayRefModel } from '@calator/schemas/stay';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { ImageWithFallback } from '@calator/ui/components/ImageWithFallback';
import { cn } from '@calator/ui/lib/cn';

import { ROUTES } from '~/features/common/constants/routes.constants.ts';

/**
 * "Which stay is this about" — one answer, rendered identically in all three tabs.
 *
 * All three feeds join a `StayRefModel` for exactly this line, and three hand-rolled
 * copies of thumbnail-plus-name-plus-city is three places for the rounding, the fallback
 * and the link to drift. It is a shared CONCERN, not merely similar-looking markup: if
 * the stay link ever needs to carry trip parameters, it needs to do so in every tab at
 * once.
 *
 * The whole line is the link target rather than just the name, because the thumbnail is
 * the part the eye goes to and a picture that is not clickable next to a name that is
 * reads as an oversight.
 */

/**
 * The thumbnail's size, and the left offset that lands a sibling line underneath the
 * stay's NAME rather than under the picture. They are declared together because they are
 * one measurement: `size-14` (3.5rem) + the row's `gap-2` (0.5rem) = `pl-16` (4rem).
 * Change one without the other and every caption in the feature goes crooked.
 */
export const REVIEWS_STAY_LINE_THUMBNAIL = 'size-14';
export const REVIEWS_STAY_LINE_TEXT_OFFSET = 'pl-16';

export interface ReviewsStayLineProps {
  stay: StayRefModel;
}

export function ReviewsStayLine({ stay }: ReviewsStayLineProps) {
  return (
    <Link
      href={ROUTES.stay(stay.slug)}
      className="focus-visible:ring-ring focus-visible:ring-offset-surface -m-1 rounded-lg p-1 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
    >
      <FlexItem align="center" gap="sm">
        <ImageWithFallback
          src={stay.images[0] ?? ''}
          // Empty alt: the stay's name is the very next thing in the accessible name of
          // this link, so describing the photo would make a screen reader say the place
          // twice. The image is decoration on a labelled link.
          alt=""
          className={cn(REVIEWS_STAY_LINE_THUMBNAIL, 'shrink-0 rounded-lg object-cover')}
        />
        <FlexItem direction="col" className="min-w-0">
          <span className="text-ink truncate font-medium">{stay.name}</span>
          <span className="text-ink-muted truncate text-sm">
            {stay.city}, {stay.country}
          </span>
        </FlexItem>
      </FlexItem>
    </Link>
  );
}
