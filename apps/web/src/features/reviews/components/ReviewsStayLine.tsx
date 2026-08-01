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
 * one measurement: `w-24` (6rem) + the row's `gap-2` (0.5rem) = `pl-26` (6.5rem). Change
 * one without the other and every caption in the feature goes crooked.
 *
 * 3:2 AND LANDSCAPE, not the square stamp this started as. A 56px square is the avatar of
 * an admin table — at that size a water tower and a market studio are two brown smudges,
 * so the picture did none of the work it was there to do and the row read as a database
 * record with a button bolted to the end of it. This is the same crop the stay cards use,
 * which is what makes a trip recognisable here: the reader has seen this exact photo
 * before, when they booked it.
 *
 * The offset is `sm:`-only. On a phone the card is ~295px wide, and spending 104px of it
 * indenting a caption left "You stayed 12 – 17 Mar 2026" wrapping onto two lines to say
 * one short thing. The alignment it buys is a desktop luxury; the words come first.
 */
export const REVIEWS_STAY_LINE_THUMBNAIL = 'h-16 w-24';
export const REVIEWS_STAY_LINE_TEXT_OFFSET = 'sm:pl-26';

export interface ReviewsStayLineProps {
  stay: StayRefModel;
}

export function ReviewsStayLine({ stay }: ReviewsStayLineProps) {
  return (
    <Link
      href={ROUTES.stay(stay.slug)}
      // `max-w-full` is what makes the truncation below actually fire. A parent that lays
      // its children out with `items-start` — which "To review" does, to keep the button
      // from stretching — sizes this link to its CONTENT, and a shrink-to-fit box has no
      // width for a child to overflow, so "The Dragon Water Tower" ran off the card
      // instead of eliding. Capping the link at its container's width restores the
      // constraint `truncate` needs, and costs nothing when the name is short: the box
      // still hugs the text rather than making dead space clickable.
      className="focus-visible:ring-ring focus-visible:ring-offset-surface -m-1 max-w-full rounded-lg p-1 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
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
        {/*
          `sm:truncate`, so the ellipsis is a DESKTOP behaviour only. Up there the name
          shares a row with an action button and eliding is the right way to lose the
          argument over width. On a phone the card is stacked and vertical space is the
          cheap thing, while the name is the one piece of text that tells the reader WHICH
          trip this is — "The Dragon Water To…" and "Bolhão Market Stu…" is the card
          failing at its only job to save a line it did not need to save.
        */}
        <FlexItem direction="col" className="min-w-0">
          <span className="text-ink font-medium sm:truncate">{stay.name}</span>
          <span className="text-ink-muted text-sm sm:truncate">
            {stay.city}, {stay.country}
          </span>
        </FlexItem>
      </FlexItem>
    </Link>
  );
}
