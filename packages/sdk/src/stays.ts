import type { z } from 'zod';

import type {
  AvailabilityQueryType,
  AvailabilityResponseType,
  StayDetailResponseType,
  StaysResponseType,
} from '@calator/schemas/api';
import type { StayModel } from '@calator/schemas/stay';
import {
  AvailabilityQuerySchema,
  AvailabilityResponseSchema,
  StayDetailResponseSchema,
  StaysQuerySchema,
  StaysResponseSchema,
} from '@calator/schemas/api';

import { ApiError } from './errors.ts';
import { request } from './request.ts';

type StaysQueryInput = z.input<typeof StaysQuerySchema>;

/**
 * Serialize a query object to a URLSearchParams string, omitting undefined values.
 * Defaults that the server already defaults are NOT emitted (e.g. page=1, pageSize=12),
 * so the URL stays clean when filters are at their defaults. Undefined is NEVER
 * serialized as the string "undefined".
 */
function serializeQuery(query: z.output<typeof StaysQuerySchema>): string {
  const params = new URLSearchParams();

  if (query.q !== undefined) params.set('q', query.q);
  if (query.type !== undefined) params.set('type', query.type);
  if (query.city !== undefined) params.set('city', query.city);
  if (query.minPrice !== undefined) params.set('minPrice', String(query.minPrice));
  if (query.maxPrice !== undefined) params.set('maxPrice', String(query.maxPrice));
  if (query.guests !== undefined) params.set('guests', String(query.guests));
  if (query.checkIn !== undefined) params.set('checkIn', query.checkIn);
  if (query.checkOut !== undefined) params.set('checkOut', query.checkOut);

  // Emit sort/page/pageSize only when they differ from the defaults, so the URL is clean.
  if (query.sort !== undefined && query.sort !== 'relevance') params.set('sort', query.sort);
  if (query.page !== undefined && query.page !== 1) params.set('page', String(query.page));
  if (query.pageSize !== undefined && query.pageSize !== 12)
    params.set('pageSize', String(query.pageSize));

  return params.toString();
}

/**
 * `GET /api/stays` — paginated search with optional filters.
 *
 * The input is validated client-side before fetch is called, so a bad query fails
 * locally with the same error shape as a server rejection, without a round-trip.
 */
export async function getStays(
  query?: StaysQueryInput,
  signal?: AbortSignal,
): Promise<StaysResponseType> {
  // Apply defaults when query is not provided.
  const queryWithDefaults = query ?? {};
  const validated = StaysQuerySchema.safeParse(queryWithDefaults);
  if (!validated.success) {
    throw ApiError.fromValidationFailure(validated.error);
  }

  const qs = serializeQuery(validated.data);
  const path = qs ? `/stays?${qs}` : '/stays';

  return request(path, StaysResponseSchema, signal !== undefined ? { signal } : {});
}

/**
 * `GET /api/stays/[idOrSlug]` — fetch a single stay with its summary.
 *
 * The route accepts either an id or a slug. The app navigates by slug (SEO-friendly
 * URLs), but both are supported. Use indexed access for the param type — never bare
 * `string`.
 */
export async function getStayDetail(
  idOrSlug: StayModel['id'] | StayModel['slug'],
  signal?: AbortSignal,
): Promise<StayDetailResponseType> {
  return request(
    `/stays/${encodeURIComponent(idOrSlug)}`,
    StayDetailResponseSchema,
    signal !== undefined ? { signal } : {},
  );
}

/**
 * `GET /api/stays/[id]/availability` — fetch blocked date ranges for a stay.
 *
 * The calendar needs the blocked ranges, not a yes/no — it has to grey out days. The
 * query is optional; when omitted, the server applies a sensible default window.
 */
export async function getAvailability(
  stayId: StayModel['id'],
  query: AvailabilityQueryType = {},
  signal?: AbortSignal,
): Promise<AvailabilityResponseType> {
  const validated = AvailabilityQuerySchema.safeParse(query);
  if (!validated.success) {
    throw ApiError.fromValidationFailure(validated.error);
  }

  const params = new URLSearchParams();
  if (validated.data.from !== undefined) params.set('from', validated.data.from);
  if (validated.data.to !== undefined) params.set('to', validated.data.to);

  const qs = params.toString();
  const path = qs
    ? `/stays/${encodeURIComponent(stayId)}/availability?${qs}`
    : `/stays/${encodeURIComponent(stayId)}/availability`;

  return request(path, AvailabilityResponseSchema, signal !== undefined ? { signal } : {});
}
