'use client';

import Link from 'next/link';

import type { StayModel } from '@calator/schemas/stay';
import { Badge } from '@calator/ui/components/Badge';
import { Card, CardBody, CardMedia } from '@calator/ui/components/Card';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { Skeleton, SkeletonText } from '@calator/ui/components/Skeleton';
import { StarRating } from '@calator/ui/components/StarRating';
import { cn } from '@calator/ui/lib/cn';

import type { TripParamsType } from '../helpers/search-params.helpers.ts';
import { ROUTES } from '../constants/routes.constants.ts';
import { withTripParams } from '../helpers/search-params.helpers.ts';
import { FavoriteButton } from './FavoriteButton.tsx';
import { MoneyText } from './MoneyText.tsx';

/**
 * One stay, as a card. Rendered by the stays grid AND by the favorites list — the same
 * fact should not look like two different things depending on which page you reached it
 * from, and two copies of this markup would eventually make it two things.
 *
 * THE STRETCHED LINK. The card is not a `<button>` and not an `<a>`; it is a surface
 * containing exactly one anchor — the title — which is then stretched over the whole card
 * with `after:absolute after:inset-0`. That is the pattern the kit's `Card` documents,
 * and the reason for it is the tab order: making the card itself clickable would put a
 * second interactive element around a heart that is already interactive, and a keyboard
 * user would tab through twenty cards twice. Here they tab once per card, and the heart
 * sits ABOVE the overlay (`relative z-10`) so it stays clickable.
 *
 * `avgRating` is a decimal and is labelled as an average, because it is one. Individual
 * ratings are integers 1–5; conflating the two is the domain error this codebase names
 * explicitly, so the card prints "4.3 avg · 14 reviews" rather than four-and-a-bit stars
 * with no explanation.
 */

export interface StayCardProps {
  stay: StayModel;
  /** The dates and party size chosen on `/stays`, carried into the details link. */
  trip?: TripParamsType;
  className?: string;
}

export function StayCard({ stay, trip = {}, className }: StayCardProps) {
  const href = withTripParams(ROUTES.stay(stay.slug), trip);
  const cover = stay.images[0] ?? '';

  return (
    <Card className={cn('relative flex flex-col overflow-hidden', className)}>
      <div className="relative">
        <CardMedia src={cover} alt={stay.name} className="aspect-[4/3]" />
        <FavoriteButton stay={stay} className="absolute top-3 right-3 z-10" />
      </div>

      <CardBody className="flex flex-1 flex-col gap-2">
        <FlexItem justify="between" align="start" gap="sm">
          <h3 className="text-ink text-base leading-snug font-semibold">
            {/*
              The one anchor on the card, stretched over the whole surface by the `after:`
              overlay — remove it and only the title text is a target.
            */}
            <Link
              href={href}
              className="rounded-md after:absolute after:inset-0 focus-visible:outline-none"
            >
              {stay.name}
            </Link>
          </h3>
          {/*
            `stay.type` is passed RAW, with no cast, and that is load-bearing. The kit may
            not import the domain, so `STAY_TYPE_COLOR` re-states the four stay types as
            plain strings — which makes this call site the one place the two spellings are
            checked against each other. Assigning directly means a fifth type in
            `packages/schemas` stops being assignable and THIS FILE fails to compile, which
            is exactly the reminder whoever adds it needs. A `satisfies` or an
            `as StayTypeColorKeyType` here would silence that and ship an uncoloured badge.
          */}
          <Badge stayType={stay.type} className="shrink-0 capitalize">
            {stay.type}
          </Badge>
        </FlexItem>

        <p className="text-ink-muted text-xs tracking-wide uppercase">
          {stay.city}, {stay.country}
        </p>

        <FlexItem align="center" gap="sm" className="text-ink-muted text-sm">
          <StarRating value={stay.avgRating} />
          <span>
            {stay.avgRating.toFixed(1)} avg · {stay.reviewCount}{' '}
            {stay.reviewCount === 1 ? 'review' : 'reviews'}
          </span>
        </FlexItem>

        <MoneyText
          cents={stay.nightlyPriceCents}
          currency={stay.currency}
          per="night"
          className="text-ink mt-auto pt-1 text-lg font-semibold"
        />
      </CardBody>
    </Card>
  );
}

/**
 * The card's structural twin, for first load.
 *
 * Same aspect ratio, same padding, same number of text lines — so when the real cards
 * arrive nothing on the page moves. That is the whole job; it is why this lives beside
 * the card it imitates rather than in a generic skeletons file, where the two would
 * drift apart the first time the card gained a row.
 */
export function StayCardSkeleton() {
  return (
    <Card className="flex flex-col overflow-hidden">
      <Skeleton className="aspect-[4/3] w-full rounded-none" />
      <CardBody className="flex flex-col gap-2">
        <SkeletonText className="w-3/4" />
        <SkeletonText className="w-1/2" />
        <SkeletonText className="w-2/3" />
        <Skeleton className="mt-1 h-6 w-1/3" />
      </CardBody>
    </Card>
  );
}
