import { NextResponse } from 'next/server';

import type { HealthResponseType } from '@calator/schemas/api';

import { withRoute } from '~/server/route.helpers.ts';

/**
 * GET /api/health — liveness check.
 *
 * Returns `{ ok: true }` when the API is reachable and the server is running. Monitoring
 * and e2e smoke tests hit this before making real requests.
 */
export const GET = withRoute(
  'GET /api/health',
  async (): Promise<NextResponse<HealthResponseType>> => {
    return NextResponse.json({ ok: true });
  },
);
