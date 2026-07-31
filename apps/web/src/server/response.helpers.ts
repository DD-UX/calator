import type { ZodError } from 'zod';
import { NextResponse } from 'next/server';

import type { ApiErrorType } from '@calator/schemas/api';
import { API_ERROR_CODE } from '@calator/schemas/api';

/**
 * Shared error responders — one shape for all error responses, proven by the SDK's
 * `safeParse` on the way out.
 *
 * An unhandled throw MUST become a 500 with the same JSON envelope, not an HTML error
 * page — the SDK parses error bodies too.
 */

/**
 * 400 Bad Request — validation failed. The `issues` field carries Zod's flattened
 * errors, so a form can place field errors next to their fields without knowing anything
 * about Zod.
 */
export function badRequest(message: string, zodError?: ZodError): NextResponse<ApiErrorType> {
  const body: ApiErrorType = {
    error: message,
    code: API_ERROR_CODE.bad_request,
    issues: zodError ? zodError.flatten() : undefined,
  };

  return NextResponse.json(body, { status: 400 });
}

/**
 * 404 Not Found — the requested resource does not exist (unknown stay slug, unknown
 * booking code).
 */
export function notFound(message: string): NextResponse<ApiErrorType> {
  const body: ApiErrorType = {
    error: message,
    code: API_ERROR_CODE.not_found,
  };

  return NextResponse.json(body, { status: 404 });
}

/**
 * 409 Conflict — the operation conflicts with the current state (overlapping booking,
 * dates no longer available).
 *
 * The caller branches on `error.code === 'conflict'` to show "these dates are no longer
 * available" instead of a generic error.
 */
export function conflict(message: string): NextResponse<ApiErrorType> {
  const body: ApiErrorType = {
    error: message,
    code: API_ERROR_CODE.conflict,
  };

  return NextResponse.json(body, { status: 409 });
}

/**
 * 422 Unprocessable Entity — the request is well-formed but semantically invalid
 * (violates a business rule that isn't a validation error).
 */
export function unprocessable(message: string): NextResponse<ApiErrorType> {
  const body: ApiErrorType = {
    error: message,
    code: API_ERROR_CODE.unprocessable,
  };

  return NextResponse.json(body, { status: 422 });
}

/**
 * 401 Unauthorized — no valid session. The caller must authenticate before accessing
 * this resource.
 */
export function unauthorized(message: string): NextResponse<ApiErrorType> {
  const body: ApiErrorType = {
    error: message,
    code: API_ERROR_CODE.unauthorized,
  };

  return NextResponse.json(body, { status: 401 });
}

/**
 * 403 Forbidden — authenticated but not permitted. The caller has a valid session but
 * lacks permission for this specific operation (not eligible to review, already reviewed).
 */
export function forbidden(message: string): NextResponse<ApiErrorType> {
  const body: ApiErrorType = {
    error: message,
    code: API_ERROR_CODE.forbidden,
  };

  return NextResponse.json(body, { status: 403 });
}

/**
 * 500 Internal Server Error — something unexpected happened. The structured error is
 * logged before this is called; the client gets only a safe message.
 */
export function internalError(
  message = 'An unexpected error occurred.',
): NextResponse<ApiErrorType> {
  const body: ApiErrorType = {
    error: message,
    code: API_ERROR_CODE.internal,
  };

  return NextResponse.json(body, { status: 500 });
}
