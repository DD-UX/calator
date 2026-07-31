import type { HealthResponseType } from '@calator/schemas/api';
import { HealthResponseSchema } from '@calator/schemas/api';

import { request } from './request.ts';

/**
 * `GET /api/health` — simple liveness check.
 *
 * Returns `{ ok: true }` when the API is reachable and the server is running. Monitoring
 * and e2e smoke tests hit this before making real requests.
 */
export async function getHealth(signal?: AbortSignal): Promise<HealthResponseType> {
  return request('/health', HealthResponseSchema, signal !== undefined ? { signal } : {});
}
