import { z } from 'zod';

/**
 * Values first, types derived — never a hand-written union mirroring a list.
 *
 * These `as const` maps are the one definition of every enumerated domain value in
 * the repo. `packages/db` imports them to build its CHECK constraints, the API
 * parses with the schemas below, and the UI iterates the maps for filter controls.
 * Adding a stay type is therefore a one-line change with no place left to forget.
 */

export const STAY_TYPE = {
  hotel: 'hotel',
  apartment: 'apartment',
  cabin: 'cabin',
  unique: 'unique',
} as const;

export const StayTypeSchema = z.enum(Object.values(STAY_TYPE));
export type StayTypeType = z.infer<typeof StayTypeSchema>;

export const REVIEW_STATUS = {
  published: 'published',
  flagged: 'flagged',
} as const;

export const ReviewStatusSchema = z.enum(Object.values(REVIEW_STATUS));
export type ReviewStatusType = z.infer<typeof ReviewStatusSchema>;

export const BOOKING_STATUS = {
  confirmed: 'confirmed',
} as const;

export const BookingStatusSchema = z.enum(Object.values(BOOKING_STATUS));
export type BookingStatusType = z.infer<typeof BookingStatusSchema>;

export const STAY_SORT = {
  relevance: 'relevance',
  price_asc: 'price_asc',
  price_desc: 'price_desc',
  rating: 'rating',
} as const;

export const StaySortSchema = z.enum(Object.values(STAY_SORT));
export type StaySortType = z.infer<typeof StaySortSchema>;

/**
 * One currency, stated once. Money is integer cents everywhere; this only tells the
 * render edge which symbol to draw.
 */
export const CURRENCY = 'EUR' as const;

/** Ratings are whole stars — the control cannot produce anything else. */
export const RATING_MIN = 1;
export const RATING_MAX = 5;

/** Taxes are a flat rate applied server-side; the client never computes a total. */
export const TAX_RATE = 0.09;

export const PAGE_SIZE_DEFAULT = 12;
export const PAGE_SIZE_MAX = 48;
