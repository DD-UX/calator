import { pino } from 'pino';

/**
 * Structured logger for route handlers.
 *
 * Every request logs one structured line with: request id, method, route, status, and
 * duration — newline-delimited JSON, in every environment.
 *
 * IMPORTANT: This module is server-only. Pino must NOT enter the edge/browser bundle —
 * it relies on Node.js streams. Keep imports of this file strictly inside route handlers
 * and other server-only code.
 *
 * NO `transport` OPTION, DELIBERATELY. A dev-only `{ target: 'pino-pretty' }` used to
 * live here and it took down every route handler in `next dev` with "unable to determine
 * transport target for pino-pretty" — a 500 on all twelve endpoints, including
 * /api/health. Two things were wrong with it: the package was never a dependency, and
 * installing it would not have been a reliable fix. Pino's transports run on worker
 * threads, and per its own bundling doc a bundler must emit the transport's worker file
 * as a separate artifact for the target to resolve at runtime; Turbopack bundles these
 * route handlers, so the target is looked up in a place it does not exist.
 *
 * Pretty output is a terminal concern, not an application one — pino's own answer is to
 * pipe: `pnpm --filter web dev | npx pino-pretty`. That keeps the process emitting the
 * one parseable format the logs are actually specified in.
 */
export const logger = pino({
  level: process.env['LOG_LEVEL'] ?? 'info',
});

export interface RequestContextType {
  requestId: string;
  method: string;
  route: string;
}

/**
 * Maps an HTTP status onto the level the completion line is logged at.
 *
 * The level is the only field an operator can filter a log stream on cheaply — `level>=40`
 * has to mean "something a client saw as a failure", or the levels are decoration. Logging
 * every completion at `info` (which this did) made a 404 storm and a healthy hour look
 * identical until you parsed the `status` field of every line.
 *
 * 5xx is `error` even though `logRequestError` already logged the stack: that call only
 * happens for an unhandled *throw*, so a handler that deliberately returns a 500 would
 * otherwise complete at `info` and never surface.
 */
function levelForStatus(status: number): 'info' | 'warn' | 'error' {
  if (status >= 500) return 'error';
  if (status >= 400) return 'warn';

  return 'info';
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
  logger[levelForStatus(status)](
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
