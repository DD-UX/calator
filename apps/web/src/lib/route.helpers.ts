import type { NextRequest, NextResponse } from 'next/server';

import type { RequestContextType } from './logger.helpers.ts';
import { logRequestComplete, logRequestError } from './logger.helpers.ts';
import { internalError } from './response.helpers.ts';

/**
 * Route handler wrapper — centralizes request logging and error handling.
 *
 * Every route handler is wrapped with this so they can focus on domain logic rather than
 * try/catch/log boilerplate. An unhandled throw becomes a 500 with the standard error
 * envelope, and every request logs exactly once with status + duration.
 *
 * Usage:
 * ```ts
 * export const GET = withRoute('GET /api/health', async () => {
 *   return NextResponse.json({ ok: true });
 * });
 * ```
 */
export function withRoute<TParams = undefined>(
  signature: string,
  handler: (
    req: NextRequest,
    context: TParams extends undefined ? { params?: never } : { params: Promise<TParams> },
  ) => Promise<NextResponse>,
): (
  req: NextRequest,
  context: TParams extends undefined ? { params?: never } : { params: Promise<TParams> },
) => Promise<NextResponse> {
  return async (req, context) => {
    const startMs = Date.now();
    const requestId = crypto.randomUUID();
    const method = req.method;

    const requestContext: RequestContextType = {
      requestId,
      method,
      route: signature,
    };

    try {
      const response = await handler(req, context);
      const durationMs = Date.now() - startMs;

      logRequestComplete(requestContext, response.status, durationMs);

      return response;
    } catch (error) {
      const durationMs = Date.now() - startMs;

      logRequestError(requestContext, error);
      const response = internalError();

      logRequestComplete(requestContext, response.status, durationMs);

      return response;
    }
  };
}
