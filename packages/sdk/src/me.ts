import type { MeResponseType } from '@calator/schemas/api';
import { MeResponseSchema } from '@calator/schemas/api';

import { request } from './request.ts';

/**
 * `GET /api/me` — fetch the current user's profile.
 *
 * The userId is resolved server-side from the cookie (falling back to DEMO_USER_ID when
 * no cookie is set). This endpoint never fails with 401 — it always returns a user.
 */
export async function getMe(signal?: AbortSignal): Promise<MeResponseType> {
  return request('/me', MeResponseSchema, signal !== undefined ? { signal } : {});
}
