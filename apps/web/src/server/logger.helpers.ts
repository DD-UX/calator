import { pino } from 'pino';

/**
 * Structured logger for route handlers.
 *
 * Every request logs one structured line with: request id, method, route, status, and
 * duration. Pino in production mode emits newline-delimited JSON; in dev it pretty-prints.
 *
 * IMPORTANT: This module is server-only. Pino must NOT enter the edge/browser bundle —
 * it relies on Node.js streams. Keep imports of this file strictly inside route handlers
 * and other server-only code.
 */
export const logger = pino(
  process.env['NODE_ENV'] === 'development'
    ? {
        level: process.env['LOG_LEVEL'] ?? 'info',
        transport: { target: 'pino-pretty', options: { colorize: true } },
      }
    : {
        level: process.env['LOG_LEVEL'] ?? 'info',
      },
);

export interface RequestContextType {
  requestId: string;
  method: string;
  route: string;
}

/**
 * Logs the completion of a request with status and duration.
 *
 * Use this in the route wrapper's finally block. The request id ties logs together when
 * multiple requests are in flight.
 */
export function logRequestComplete(
  context: RequestContextType,
  status: number,
  durationMs: number,
): void {
  logger.info(
    {
      requestId: context.requestId,
      method: context.method,
      route: context.route,
      status,
      durationMs,
    },
    `${context.method} ${context.route} ${status} ${durationMs}ms`,
  );
}

/**
 * Logs an error that occurred during request handling.
 *
 * Called before responding with a 500, so the structured log contains the stack and the
 * error message in a parseable shape — not buried in a single-line string.
 */
export function logRequestError(context: RequestContextType, error: unknown): void {
  logger.error(
    {
      requestId: context.requestId,
      method: context.method,
      route: context.route,
      error:
        error instanceof Error ? { message: error.message, stack: error.stack } : String(error),
    },
    `${context.method} ${context.route} failed`,
  );
}
