import type { ZodError } from 'zod';

import type { ApiErrorCodeType, ApiErrorType } from '@calator/schemas/api';
import { API_ERROR_CODE } from '@calator/schemas/api';

/**
 * The only error type the SDK throws. Every failure — a 404 from the server, a
 * response that fails to parse, a network timeout — surfaces as this, so callers
 * never have to catch multiple types or branch on `instanceof` across more than one
 * class.
 *
 * The prototype chain is restored so `instanceof ApiError` works correctly after a
 * cross-realm boundary or after bundlers transform the class.
 */
export class ApiError extends Error {
  public override readonly name = 'ApiError';
  public readonly status: number;
  public readonly code: ApiErrorCodeType;
  public readonly issues?: ApiErrorType['issues'];

  constructor(
    status: number,
    code: ApiErrorCodeType,
    message: string,
    issues?: ApiErrorType['issues'],
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.issues = issues;

    Object.setPrototypeOf(this, ApiError.prototype);
  }

  /**
   * Extracts field-level errors in a shape react-hook-form can consume directly. Returns
   * an empty object when there are no field errors, never undefined — so the caller can
   * always spread it without a guard.
   */
  public fieldErrors(): Record<string, string[] | undefined> {
    return this.issues?.fieldErrors ?? {};
  }

  /**
   * Server sent a well-formed API error response; we have its exact code and message.
   */
  public static fromApiErrorBody(status: number, body: ApiErrorType): ApiError {
    return new ApiError(status, body.code, body.error, body.issues);
  }

  /**
   * Server returned a non-OK status but the body did not match ApiErrorSchema — an HTML
   * 502 from a proxy, an empty 500, a text error page. We synthesize a code from the
   * status so the caller can still branch on 404 vs 500.
   */
  public static fromUnknownErrorResponse(status: number, bodyText: string): ApiError {
    const code = statusToCode(status);
    const message = bodyText.trim() || `Request failed with status ${status}`;
    return new ApiError(status, code, message);
  }

  /**
   * The response body was OK but failed to parse against the expected schema — a contract
   * violation. This is the failure the SDK exists to catch.
   */
  public static fromValidationFailure(zodError: ZodError): ApiError {
    const flattened = zodError.flatten();
    return new ApiError(
      0,
      API_ERROR_CODE.unprocessable,
      'Response did not match the expected schema.',
      flattened,
    );
  }

  /**
   * Network error (offline, DNS failure, AbortError). Status 0 signals "never reached the
   * server" — not an HTTP status code.
   */
  public static fromNetworkError(error: Error): ApiError {
    const message =
      error.name === 'AbortError' ? 'Request was cancelled.' : `Network error: ${error.message}`;
    return new ApiError(0, API_ERROR_CODE.internal, message);
  }
}

/**
 * Type guard for narrowing `unknown` error into `ApiError`. Consumers branch on
 * `error.status === 404` or `error.code === 'conflict'` to pick recovery UI; a guard
 * beats a cast.
 */
export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/**
 * 401 and 403 arrive at the same `catch` and mean opposite things, so they get their own
 * guards rather than leaving every call site to remember which number is which.
 *
 * "You are not signed in" is fixable by signing in, and the UI's answer is the welcome
 * gate. "You are signed in and still may not do this" is not fixable by signing in, and
 * offering the gate there would send someone in a circle. The server already says which,
 * in `code`; these two make the distinction hard to ignore.
 *
 * `code` is read rather than `status`, because it survives both routes into an ApiError:
 * a well-formed error body carries the server's own code, and a mangled one gets a code
 * synthesized from the status.
 */
export function isUnauthorized(error: unknown): error is ApiError {
  return isApiError(error) && error.code === API_ERROR_CODE.unauthorized;
}

/**
 * A refusal that signing in will not lift — no qualifying stay, or a review already
 * written. The message is written for a human and is meant to be shown: it names the
 * condition that would lift the refusal, which a generic "not allowed" cannot.
 */
export function isForbidden(error: unknown): error is ApiError {
  return isApiError(error) && error.code === API_ERROR_CODE.forbidden;
}

/**
 * Maps HTTP status codes to API error codes. Called when the server responds with a
 * non-OK status but the body is not parseable as an ApiErrorSchema — we still need a
 * code for the caller to branch on.
 */
function statusToCode(status: number): ApiErrorCodeType {
  if (status === 401) return API_ERROR_CODE.unauthorized;
  if (status === 403) return API_ERROR_CODE.forbidden;
  if (status === 404) return API_ERROR_CODE.not_found;
  if (status === 409) return API_ERROR_CODE.conflict;
  if (status === 400 || status === 422) return API_ERROR_CODE.unprocessable;
  if (status >= 500) return API_ERROR_CODE.internal;
  return API_ERROR_CODE.bad_request;
}
