import { z } from 'zod';

import { BookingSchema, BookingWithStaySchema } from './booking.ts';
import { PAGE_SIZE_DEFAULT, PAGE_SIZE_MAX, StaySortSchema, StayTypeSchema } from './constants.ts';
import { DateRangeSchema, IsoDateSchema } from './date-range.ts';
import { FavoriteWithStaySchema } from './favorite.ts';
import { GuestReviewWithStaySchema } from './guest-review.ts';
import { ReviewWithAuthorSchema, ReviewWithStaySchema } from './review.ts';
import { ReviewableStaySchema } from './reviewable-stay.ts';
import { StayDetailSchema, StaySchema } from './stay.ts';
import { UserSchema } from './user.ts';

/**
 * The wire contracts. Route handlers `safeParse` the input schemas on the way in; the
 * SDK `safeParse`s the output schemas on the way out. One definition, proven at
 * runtime on both sides — so a shape change that only lands on one side fails loudly
 * in a test instead of quietly in a component.
 */

/* -------------------------------------------------------------------------- */
/* Errors                                                                      */
/* -------------------------------------------------------------------------- */

export const API_ERROR_CODE = {
  bad_request: 'bad_request',
  unauthorized: 'unauthorized',
  forbidden: 'forbidden',
  not_found: 'not_found',
  conflict: 'conflict',
  unprocessable: 'unprocessable',
  internal: 'internal',
} as const;

export const ApiErrorCodeSchema = z.enum(Object.values(API_ERROR_CODE));
export type ApiErrorCodeType = z.infer<typeof ApiErrorCodeSchema>;

/**
 * `issues` is Zod's flattened shape, passed through untouched: field errors land next
 * to their fields in a form without the UI having to know anything about Zod.
 */
export const ApiErrorSchema = z.object({
  error: z.string(),
  code: ApiErrorCodeSchema,
  issues: z
    .object({
      formErrors: z.array(z.string()),
      fieldErrors: z.record(z.string(), z.array(z.string()).optional()),
    })
    .optional(),
});

export type ApiErrorType = z.infer<typeof ApiErrorSchema>;

/* -------------------------------------------------------------------------- */
/* Pagination                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * A factory rather than a generic interface: the item schema has to be a real schema
 * at runtime for the SDK to parse the payload, not just a type parameter erased at
 * compile time.
 */
export function paginated<T extends z.ZodType>(itemSchema: T) {
  return z.object({
    items: z.array(itemSchema),
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
  });
}

/* -------------------------------------------------------------------------- */
/* GET /api/stays                                                              */
/* -------------------------------------------------------------------------- */

/**
 * Parsed from `URLSearchParams`, so every field arrives as a string and is coerced
 * here. This schema is also what the search page's URL state is validated against —
 * the query string is the state, and this is its type.
 */
export const StaysQuerySchema = z
  .object({
    q: z.string().trim().min(1).optional(),
    type: StayTypeSchema.optional(),
    city: z.string().trim().min(1).optional(),
    minPrice: z.coerce.number().int().nonnegative().optional(),
    maxPrice: z.coerce.number().int().nonnegative().optional(),
    guests: z.coerce.number().int().positive().max(20).optional(),
    checkIn: IsoDateSchema.optional(),
    checkOut: IsoDateSchema.optional(),
    sort: StaySortSchema.default('relevance'),
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce.number().int().positive().max(PAGE_SIZE_MAX).default(PAGE_SIZE_DEFAULT),
  })
  .refine((query) => !query.checkIn || !query.checkOut || query.checkIn < query.checkOut, {
    message: 'Check-out must be after check-in.',
    path: ['checkOut'],
  })
  .refine(
    (query) =>
      query.minPrice === undefined ||
      query.maxPrice === undefined ||
      query.minPrice <= query.maxPrice,
    { message: 'The minimum price cannot exceed the maximum.', path: ['maxPrice'] },
  );

export type StaysQueryType = z.infer<typeof StaysQuerySchema>;

export const StaysResponseSchema = paginated(StaySchema);
export type StaysResponseType = z.infer<typeof StaysResponseSchema>;

export const StayDetailResponseSchema = StayDetailSchema;
export type StayDetailResponseType = z.infer<typeof StayDetailResponseSchema>;

/* -------------------------------------------------------------------------- */
/* GET /api/stays/[id]/availability                                            */
/* -------------------------------------------------------------------------- */

export const AvailabilityQuerySchema = z.object({
  from: IsoDateSchema.optional(),
  to: IsoDateSchema.optional(),
});

export type AvailabilityQueryType = z.infer<typeof AvailabilityQuerySchema>;

/** The calendar needs the blocked ranges, not a yes/no — it has to grey out days. */
export const AvailabilityResponseSchema = z.object({
  stayId: StaySchema.shape.id,
  blocked: z.array(DateRangeSchema),
});

export type AvailabilityResponseType = z.infer<typeof AvailabilityResponseSchema>;

/* -------------------------------------------------------------------------- */
/* Reviews                                                                     */
/* -------------------------------------------------------------------------- */

export const ReviewsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(PAGE_SIZE_MAX).default(PAGE_SIZE_DEFAULT),
});

export type ReviewsQueryType = z.infer<typeof ReviewsQuerySchema>;

export const ReviewsResponseSchema = paginated(ReviewWithAuthorSchema);
export type ReviewsResponseType = z.infer<typeof ReviewsResponseSchema>;

/**
 * A moderated review gets 202 and this body — never the review itself. "Held for
 * review" must not be able to render publicly by accident, so the endpoint does not
 * hand the caller something renderable.
 */
export const CreateReviewResponseSchema = z.discriminatedUnion('outcome', [
  z.object({ outcome: z.literal('published'), review: ReviewWithAuthorSchema }),
  z.object({ outcome: z.literal('held'), message: z.string() }),
]);

export type CreateReviewResponseType = z.infer<typeof CreateReviewResponseSchema>;

/* -------------------------------------------------------------------------- */
/* The signed-in user's review world — GET /api/users/me/*                     */
/* -------------------------------------------------------------------------- */

/**
 * Three feeds, three tabs, one identity — resolved from the cookie in every case.
 *
 * `me` is in the PATH rather than a `userId` query parameter, and that is the contract,
 * not a naming preference: a parameter is a thing a caller supplies, and the first person
 * to try `?userId=` on a route that has one has found everyone else's reviews. There is
 * nothing to supply here. The path says whose, the cookie answers it.
 *
 * Unpaginated on purpose. These are one person's own records over one demo lifetime —
 * tens of rows, not thousands — and a page control over a list that never fills a screen
 * is furniture. The envelopes still carry `items` so that adding paging later is an
 * additive change to the schema rather than a shape change through every consumer.
 */
export const MyReviewsResponseSchema = z.object({
  items: z.array(ReviewWithStaySchema),
});

export type MyReviewsResponseType = z.infer<typeof MyReviewsResponseSchema>;

export const MyGuestReviewsResponseSchema = z.object({
  items: z.array(GuestReviewWithStaySchema),
});

export type MyGuestReviewsResponseType = z.infer<typeof MyGuestReviewsResponseSchema>;

export const ReviewableStaysResponseSchema = z.object({
  items: z.array(ReviewableStaySchema),
});

export type ReviewableStaysResponseType = z.infer<typeof ReviewableStaysResponseSchema>;

/* -------------------------------------------------------------------------- */
/* Favorites                                                                   */
/* -------------------------------------------------------------------------- */

export const FavoritesResponseSchema = z.object({
  items: z.array(FavoriteWithStaySchema),
});

export type FavoritesResponseType = z.infer<typeof FavoritesResponseSchema>;

export const FavoriteMutationResponseSchema = z.object({
  stayId: StaySchema.shape.id,
  favorited: z.boolean(),
});

export type FavoriteMutationResponseType = z.infer<typeof FavoriteMutationResponseSchema>;

/* -------------------------------------------------------------------------- */
/* Bookings & identity                                                         */
/* -------------------------------------------------------------------------- */

export const CreateBookingResponseSchema = BookingWithStaySchema;
export type CreateBookingResponseType = z.infer<typeof CreateBookingResponseSchema>;

export const BookingResponseSchema = BookingWithStaySchema;
export type BookingResponseType = z.infer<typeof BookingResponseSchema>;

export { BookingSchema };

export const MeResponseSchema = UserSchema;
export type MeResponseType = z.infer<typeof MeResponseSchema>;

/**
 * `POST /api/session` answers with the user it just became, rather than `{ ok: true }`.
 *
 * The welcome gate renders that name and avatar, so returning the row removes the second
 * round trip that a bare acknowledgement would force — and, more usefully, it makes the
 * endpoint self-describing: whoever the demo enters as is visible in the response instead
 * of being a server-side constant the client has to take on faith.
 *
 * There is no matching input schema on purpose. The request body is empty, because an
 * endpoint that accepts the identity it is about to grant is auth with the lock left off.
 */
export const EnterSessionResponseSchema = UserSchema;
export type EnterSessionResponseType = z.infer<typeof EnterSessionResponseSchema>;

/** `DELETE /api/session` answers 204 — there is nothing to say beyond "done". */
export const LeaveSessionResponseSchema = z.void();
export type LeaveSessionResponseType = z.infer<typeof LeaveSessionResponseSchema>;

export const HealthResponseSchema = z.object({ ok: z.literal(true) });
export type HealthResponseType = z.infer<typeof HealthResponseSchema>;
