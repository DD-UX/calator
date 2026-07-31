import type { FavoriteMutationResponseType, FavoritesResponseType } from '@calator/schemas/api';
import type { StayModel } from '@calator/schemas/stay';
import { FavoriteMutationResponseSchema, FavoritesResponseSchema } from '@calator/schemas/api';

import { request } from './request.ts';

/**
 * `GET /api/favorites` — fetch the current user's favorites, with the stays joined.
 *
 * Returns an array, not paginated — favorites are a short list shown in full.
 */
export async function getFavorites(signal?: AbortSignal): Promise<FavoritesResponseType> {
  return request('/favorites', FavoritesResponseSchema, signal !== undefined ? { signal } : {});
}

/**
 * `PUT /api/favorites/[stayId]` — add a stay to favorites.
 *
 * Idempotent: calling it twice is the same as calling it once. The userId is resolved
 * server-side from the cookie and is NOT sent in the body.
 */
export async function addFavorite(
  stayId: StayModel['id'],
  signal?: AbortSignal,
): Promise<FavoriteMutationResponseType> {
  const requestOptions: { method: 'PUT'; signal?: AbortSignal } = { method: 'PUT' };
  if (signal !== undefined) {
    requestOptions.signal = signal;
  }
  return request(
    `/favorites/${encodeURIComponent(stayId)}`,
    FavoriteMutationResponseSchema,
    requestOptions,
  );
}

/**
 * `DELETE /api/favorites/[stayId]` — remove a stay from favorites.
 *
 * Idempotent: calling it twice is the same as calling it once. These are ADDRESSED
 * writes, not a toggle — a retry after a flaky network is always safe.
 */
export async function removeFavorite(
  stayId: StayModel['id'],
  signal?: AbortSignal,
): Promise<FavoriteMutationResponseType> {
  const requestOptions: { method: 'DELETE'; signal?: AbortSignal } = { method: 'DELETE' };
  if (signal !== undefined) {
    requestOptions.signal = signal;
  }
  return request(
    `/favorites/${encodeURIComponent(stayId)}`,
    FavoriteMutationResponseSchema,
    requestOptions,
  );
}
