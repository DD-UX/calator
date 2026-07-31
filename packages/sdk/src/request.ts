import type { ZodType } from 'zod';

import { ApiErrorSchema } from '@calator/schemas/api';

import { ApiError } from './errors.ts';

/**
 * The base URL for all API requests. Relative by default — works unconfigured on
 * localhost and on Vercel. For non-browser callers (Playwright, Node) that have no
 * relative-URL base, call `setApiBase()` with an absolute URL before making requests.
 */
let apiBase = '/api';

/**
 * Override the base URL for non-browser environments. Playwright tests running against
 * localhost:3000 call this in global setup; SSR hitting its own API during a build
 * would do the same.
 */
export function setApiBase(base: string): void {
  apiBase = base;
}

export function getApiBase(): string {
  return apiBase;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

/**
 * The one function every endpoint goes through, so safeParse can never be forgotten.
 *
 * - Non-OK responses: try to parse as ApiErrorSchema. If it matches, throw ApiError with
 *   the server's code/message/issues. If it does NOT match (HTML 502, empty body), throw
 *   ApiError with a synthesized code derived from the status.
 * - OK responses: safeParse the body against the endpoint's response schema. On mismatch,
 *   throw ApiError — a contract violation is exactly the failure this package exists to
 *   catch.
 * - 204/empty bodies are handled without crashing.
 * - Network errors (offline, DNS, abort) are wrapped in ApiError so callers have exactly
 *   one error type to catch.
 */
export async function request<T>(
  path: string,
  responseSchema: ZodType<T>,
  options: RequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, signal } = options;

  const url = `${apiBase}${path}`;
  const headers: HeadersInit = {};

  let fetchBody: BodyInit | null = null;
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    fetchBody = JSON.stringify(body);
  }

  // Build the fetch options, omitting undefined keys to satisfy exactOptionalPropertyTypes.
  const fetchOptions: RequestInit = { method, headers, body: fetchBody };
  if (signal !== undefined) {
    fetchOptions.signal = signal;
  }

  let response: Response;
  try {
    response = await fetch(url, fetchOptions);
  } catch (error) {
    // Network error (offline, DNS failure, AbortError from signal). Status 0 signals
    // "never reached the server" — not an HTTP status code.
    throw ApiError.fromNetworkError(error as Error);
  }

  // 204 No Content or truly empty body — return early before attempting to parse JSON.
  // An endpoint that returns 204 should be typed with `z.void()` or `z.undefined()`.
  if (response.status === 204 || response.headers.get('Content-Length') === '0') {
    const emptyResult = responseSchema.safeParse(undefined);
    if (!emptyResult.success) {
      throw ApiError.fromValidationFailure(emptyResult.error);
    }
    return emptyResult.data;
  }

  const text = await response.text();

  if (!response.ok) {
    // Try to parse as a well-formed API error. If it matches, we have the server's own
    // code/message/issues.
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      // Not JSON — an HTML error page, a proxy 502, etc. Synthesize a code from status.
      throw ApiError.fromUnknownErrorResponse(response.status, text);
    }

    const errorResult = ApiErrorSchema.safeParse(json);
    if (errorResult.success) {
      throw ApiError.fromApiErrorBody(response.status, errorResult.data);
    }

    // JSON, but not matching ApiErrorSchema. Still synthesize a code.
    throw ApiError.fromUnknownErrorResponse(response.status, text);
  }

  // OK response — parse against the expected schema. A mismatch is a contract violation.
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (error) {
    // OK status but unparseable body — this should never happen if the server is
    // well-behaved, but treat it as a contract violation.
    throw new ApiError(
      response.status,
      'unprocessable',
      `Response body was not valid JSON: ${(error as Error).message}`,
    );
  }

  const result = responseSchema.safeParse(json);
  if (!result.success) {
    throw ApiError.fromValidationFailure(result.error);
  }

  return result.data;
}
