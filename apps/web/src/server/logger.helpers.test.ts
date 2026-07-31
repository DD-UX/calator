import { afterEach, describe, expect, it, vi } from 'vitest';

import { logger, logRequestComplete, logRequestError } from './logger.helpers.ts';

/**
 * Tests for the request log lines.
 *
 * The assertions are about the LEVEL, not the message. Level is the one field an operator
 * filters a stream on cheaply, so `level>=40` has to mean "a client saw a failure" — when
 * every completion logged at `info` (which it did), a 404 storm and a healthy hour were
 * indistinguishable without parsing the `status` field of every line.
 *
 * Spying on the shared `logger` rather than asserting on captured stdout keeps this a unit
 * test: pino's transport, serializers, and destination are its own concern and are not
 * what regressed.
 */
const CONTEXT = {
  requestId: 'req_test',
  method: 'GET',
  route: '/api/stays',
} as const;

afterEach(() => {
  vi.restoreAllMocks();
});

describe('logRequestComplete', () => {
  it('logs a 2xx completion at info', () => {
    const info = vi.spyOn(logger, 'info').mockImplementation(() => undefined);

    logRequestComplete(CONTEXT, 200, 12);

    expect(info).toHaveBeenCalledTimes(1);
    expect(info.mock.calls[0]?.[0]).toMatchObject({ status: 200, durationMs: 12 });
  });

  it('logs a 3xx completion at info — a redirect is not a failure', () => {
    const info = vi.spyOn(logger, 'info').mockImplementation(() => undefined);

    logRequestComplete(CONTEXT, 304, 3);

    expect(info).toHaveBeenCalledTimes(1);
  });

  it('logs a 4xx completion at warn', () => {
    const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
    const info = vi.spyOn(logger, 'info').mockImplementation(() => undefined);

    logRequestComplete(CONTEXT, 404, 5);

    expect(warn).toHaveBeenCalledTimes(1);
    expect(info).not.toHaveBeenCalled();
  });

  it('logs a 409 at warn — a conflict is a client-visible failure, not noise', () => {
    const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);

    logRequestComplete(CONTEXT, 409, 7);

    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('logs a 5xx completion at error even when nothing threw', () => {
    // `logRequestError` only fires for an unhandled throw, so a handler that deliberately
    // RETURNS a 500 would otherwise complete at info and never surface.
    const error = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
    const info = vi.spyOn(logger, 'info').mockImplementation(() => undefined);

    logRequestComplete(CONTEXT, 500, 21);

    expect(error).toHaveBeenCalledTimes(1);
    expect(info).not.toHaveBeenCalled();
  });

  it('carries the request id, method, and route on every line', () => {
    const info = vi.spyOn(logger, 'info').mockImplementation(() => undefined);

    logRequestComplete(CONTEXT, 200, 1);

    expect(info.mock.calls[0]?.[0]).toMatchObject({
      requestId: 'req_test',
      method: 'GET',
      route: '/api/stays',
    });
  });
});

describe('logRequestError', () => {
  it('flattens an Error into a parseable message and stack', () => {
    const error = vi.spyOn(logger, 'error').mockImplementation(() => undefined);

    logRequestError(CONTEXT, new Error('boom'));

    const payload = error.mock.calls[0]?.[0] as { error: { message: string; stack?: string } };
    expect(payload.error.message).toBe('boom');
    expect(payload.error.stack).toContain('boom');
  });

  it('stringifies a non-Error throw rather than logging an empty object', () => {
    // `throw 'string'` is legal JavaScript, and `{ error: {} }` in a log is worse than useless.
    const error = vi.spyOn(logger, 'error').mockImplementation(() => undefined);

    logRequestError(CONTEXT, 'not an error object');

    expect(error.mock.calls[0]?.[0]).toMatchObject({ error: 'not an error object' });
  });
});
