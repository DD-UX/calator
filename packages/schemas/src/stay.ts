import { z } from 'zod';

import { StayTypeSchema } from './constants.ts';

/**
 * The entity is derived from the schema, never written alongside it. A hand-written
 * `interface Stay` is a parallel truth, and parallel truths drift.
 */
export const StaySchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  type: StayTypeSchema,
  city: z.string(),
  country: z.string(),
  lat: z.number(),
  lng: z.number(),
  description: z.string(),
  amenities: z.array(z.string()),
  images: z.array(z.url()),
  nightlyPriceCents: z.number().int().nonnegative(),
  currency: z.string(),
  cleaningFeeCents: z.number().int().nonnegative(),
  maxGuests: z.number().int().positive(),

  /**
   * An AVERAGE, and decimal because averages are. Individual ratings are integers
   * (see `review.ts`); the UI labels this one as an average and shows one decimal.
   * Never "fix" one of these to match the other — they are different quantities.
   */
  avgRating: z.number().min(0).max(5),
  reviewCount: z.number().int().nonnegative(),

  createdAt: z.string(),
});

export type StayModel = z.infer<typeof StaySchema>;

/**
 * Authored at seed time to read like an LLM summary distilled from that stay's
 * reviews — which is what it is standing in for.
 */
export const StaySummarySchema = z.object({
  stayId: StaySchema.shape.id,
  summary: z.string(),
  highlights: z.array(z.string()),
  vibeTags: z.array(z.string()),
});

export type StaySummaryModel = z.infer<typeof StaySummarySchema>;

/** What `GET /api/stays/[id]` returns: the stay plus its summary, if one exists. */
export const StayDetailSchema = StaySchema.extend({
  summary: StaySummarySchema.nullable(),
});

export type StayDetailModel = z.infer<typeof StayDetailSchema>;
