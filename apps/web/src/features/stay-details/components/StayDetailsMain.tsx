'use client';

import { MapPin, Users } from 'lucide-react';

import type { StayDetailModel } from '@calator/schemas/stay';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { StarRating } from '@calator/ui/components/StarRating';

import { FavoriteButton } from '~/features/common/components/FavoriteButton.tsx';

import { formatStayType } from '../helpers/format.helpers.ts';

/**
 * Stay main section: name, location, type, rating, amenities, description, summary.
 *
 * The app header owns the single `<h1>` (the brand). Pages start at `<h2>` for the
 * entity, and section headings step down to `<h3>`.
 *
 * The rating is an AGGREGATE (decimal, labeled): "4.3 avg · 14 reviews", NOT rendered
 * as an integer star input.
 */

export interface StayDetailsMainProps {
  stay: StayDetailModel;
}

export function StayDetailsMain({ stay }: StayDetailsMainProps) {
  const {
    name,
    type,
    city,
    country,
    description,
    amenities,
    maxGuests,
    avgRating,
    reviewCount,
    summary,
  } = stay;

  return (
    <FlexItem direction="col" gap="lg" className="mb-8">
      {/* Header: name, location, type, rating, heart */}
      <FlexItem direction="col" gap="sm">
        <FlexItem justify="between" align="start" className="flex-wrap">
          <h2 className="text-ink text-3xl font-bold md:text-4xl">{name}</h2>
          <FavoriteButton stay={stay} className="mt-1" />
        </FlexItem>

        <FlexItem direction="col" gap="xs" className="text-ink-muted text-sm">
          <FlexItem align="center" gap="xs">
            <MapPin className="size-4" strokeWidth={1.5} />
            <span>
              {city}, {country}
            </span>
          </FlexItem>

          <FlexItem align="center" gap="xs">
            <Users className="size-4" strokeWidth={1.5} />
            <span>
              {formatStayType(type)} · Up to {maxGuests} {maxGuests === 1 ? 'guest' : 'guests'}
            </span>
          </FlexItem>
        </FlexItem>

        {/* Rating (aggregate, labeled as such) */}
        {reviewCount > 0 && (
          <FlexItem align="center" gap="sm">
            <StarRating value={avgRating} />
            <span className="text-ink-muted text-sm">
              {avgRating.toFixed(1)} avg · {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}
            </span>
          </FlexItem>
        )}
      </FlexItem>

      {/* Description */}
      <div>
        <h3 className="text-ink mb-2 text-xl font-semibold">About this stay</h3>
        <p className="text-ink-muted leading-relaxed">{description}</p>
      </div>

      {/* AI-generated summary (if present) */}
      {summary && (
        <div>
          <h3 className="text-ink mb-2 text-xl font-semibold">Guest highlights</h3>
          <p className="text-ink-muted mb-3 leading-relaxed">{summary.summary}</p>

          {summary.highlights.length > 0 && (
            <ul className="text-ink-muted mb-3 list-inside list-disc space-y-1">
              {summary.highlights.map((highlight, index) => (
                <li key={index}>{highlight}</li>
              ))}
            </ul>
          )}

          {summary.vibeTags.length > 0 && (
            <FlexItem gap="sm" wrap>
              {summary.vibeTags.map((tag) => (
                <span
                  key={tag}
                  className="bg-surface-sunken text-ink-muted rounded-full px-3 py-1 text-sm"
                >
                  {tag}
                </span>
              ))}
            </FlexItem>
          )}
        </div>
      )}

      {/* Amenities */}
      {amenities.length > 0 && (
        <div>
          <h3 className="text-ink mb-2 text-xl font-semibold">Amenities</h3>
          <FlexItem gap="sm" wrap>
            {amenities.map((amenity) => (
              <span
                key={amenity}
                className="bg-accent-soft text-accent rounded-lg px-3 py-2 text-sm font-medium"
              >
                {amenity}
              </span>
            ))}
          </FlexItem>
        </div>
      )}
    </FlexItem>
  );
}
