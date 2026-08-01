import type { ZodError } from 'zod';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { API_ERROR_CODE } from '@calator/schemas/api';

import { ApiError, isApiError, isForbidden, isUnauthorized } from './errors.ts';

describe('ApiError', () => {
  it('should create an ApiError with all fields', () => {
    const error = new ApiError(404, API_ERROR_CODE.not_found, 'Stay not found', {
      formErrors: [],
      fieldErrors: { stayId: ['Invalid ID'] },
    });

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.name).toBe('ApiError');
    expect(error.status).toBe(404);
    expect(error.code).toBe('not_found');
    expect(error.message).toBe('Stay not found');
    expect(error.issues?.fieldErrors).toEqual({ stayId: ['Invalid ID'] });
  });

  it('should expose field errors for form binding', () => {
    const error = new ApiError(400, API_ERROR_CODE.bad_request, 'Validation failed', {
      formErrors: [],
      fieldErrors: {
        rating: ['Must be between 1 and 5'],
        body: ['Must be at least 20 characters'],
      },
    });

    const fieldErrors = error.fieldErrors();
    expect(fieldErrors).toEqual({
      rating: ['Must be between 1 and 5'],
      body: ['Must be at least 20 characters'],
    });
  });

  it('should return an empty object when there are no field errors', () => {
    const error = new ApiError(500, API_ERROR_CODE.internal, 'Internal server error');
    expect(error.fieldErrors()).toEqual({});
  });

  it('should create from a well-formed API error body', () => {
    const error = ApiError.fromApiErrorBody(409, {
      error: 'These dates are no longer available',
      code: API_ERROR_CODE.conflict,
      issues: {
        formErrors: [],
        fieldErrors: { checkIn: ['Dates conflict with an existing booking'] },
      },
    });

    expect(error.status).toBe(409);
    expect(error.code).toBe('conflict');
    expect(error.message).toBe('These dates are no longer available');
    expect(error.issues?.fieldErrors?.checkIn).toEqual(['Dates conflict with an existing booking']);
  });

  it('should map 401 to unauthorized', () => {
    const error = ApiError.fromUnknownErrorResponse(401, 'Unauthorized');
    expect(error.status).toBe(401);
    expect(error.code).toBe('unauthorized');
  });

  it('should map 403 to forbidden', () => {
    const error = ApiError.fromUnknownErrorResponse(403, 'Forbidden');
    expect(error.status).toBe(403);
    expect(error.code).toBe('forbidden');
  });

  it('should synthesize a code from status when the body is not JSON', () => {
    const error = ApiError.fromUnknownErrorResponse(502, '<html>Bad Gateway</html>');

    expect(error.status).toBe(502);
    expect(error.code).toBe('internal');
    expect(error.message).toBe('<html>Bad Gateway</html>');
  });

  it('should use a fallback message when the body is empty', () => {
    const error = ApiError.fromUnknownErrorResponse(500, '');

    expect(error.status).toBe(500);
    expect(error.code).toBe('internal');
    expect(error.message).toBe('Request failed with status 500');
  });

  it('should create from a Zod validation failure', () => {
    let zodError: ZodError | undefined;
    try {
      // Intentionally fail a parse to capture the ZodError.
      const schema = z.object({ id: z.string() });
      schema.parse({ id: 123 });
    } catch (e) {
      zodError = e as ZodError;
    }

    expect(zodError).toBeDefined();
    const error = ApiError.fromValidationFailure(zodError as ZodError);

    expect(error.status).toBe(0);
    expect(error.code).toBe('unprocessable');
    expect(error.message).toBe('Response did not match the expected schema.');
    expect(error.issues).toBeDefined();
  });

  it('should create from a network error', () => {
    const networkError = new Error('Failed to fetch');
    const error = ApiError.fromNetworkError(networkError);

    expect(error.status).toBe(0);
    expect(error.code).toBe('internal');
    expect(error.message).toBe('Network error: Failed to fetch');
  });

  it('should recognize an AbortError and use a friendlier message', () => {
    const abortError = new Error('The operation was aborted');
    abortError.name = 'AbortError';
    const error = ApiError.fromNetworkError(abortError);

    expect(error.status).toBe(0);
    expect(error.code).toBe('internal');
    expect(error.message).toBe('Request was cancelled.');
  });
});

describe('isApiError', () => {
  it('should return true for ApiError instances', () => {
    const error = new ApiError(404, API_ERROR_CODE.not_found, 'Not found');
    expect(isApiError(error)).toBe(true);
  });

  it('should return false for plain Error instances', () => {
    const error = new Error('Something went wrong');
    expect(isApiError(error)).toBe(false);
  });

  it('should return false for non-Error values', () => {
    expect(isApiError(null)).toBe(false);
    expect(isApiError(undefined)).toBe(false);
    expect(isApiError('error')).toBe(false);
    expect(isApiError({ message: 'error' })).toBe(false);
  });

  it('should narrow the type correctly', () => {
    const error: unknown = new ApiError(409, API_ERROR_CODE.conflict, 'Conflict');

    if (isApiError(error)) {
      // Type should be narrowed to ApiError, so these properties exist.
      expect(error.status).toBe(409);
      expect(error.code).toBe('conflict');
      expect(error.message).toBe('Conflict');
    } else {
      throw new Error('Type guard failed');
    }
  });
});

describe('isUnauthorized / isForbidden', () => {
  const unauthorized = new ApiError(401, API_ERROR_CODE.unauthorized, 'You must be signed in.');
  const forbidden = new ApiError(403, API_ERROR_CODE.forbidden, 'You have not stayed here.');

  it('tells the two refusals apart', () => {
    // The whole point: they arrive at the same catch and mean opposite things. One is
    // fixed by signing in; the other is not, and offering the gate for it sends someone
    // in a circle.
    expect(isUnauthorized(unauthorized)).toBe(true);
    expect(isForbidden(unauthorized)).toBe(false);

    expect(isForbidden(forbidden)).toBe(true);
    expect(isUnauthorized(forbidden)).toBe(false);
  });

  it('ignores other API errors', () => {
    const conflict = new ApiError(409, API_ERROR_CODE.conflict, 'Those dates just went.');

    expect(isUnauthorized(conflict)).toBe(false);
    expect(isForbidden(conflict)).toBe(false);
  });

  it('returns false for anything that is not an ApiError', () => {
    expect(isUnauthorized(new Error('403'))).toBe(false);
    expect(isForbidden(null)).toBe(false);
    expect(isForbidden({ code: 'forbidden' })).toBe(false);
  });

  it('narrows to ApiError so the message can be shown', () => {
    const error: unknown = forbidden;

    if (isForbidden(error)) {
      // The server writes these for a human and they name the condition that would lift
      // the refusal, so rendering `error.message` directly is the intended use.
      expect(error.message).toBe('You have not stayed here.');
    } else {
      throw new Error('Type guard failed');
    }
  });

  it('recognises a refusal whose code was synthesized from the status', () => {
    // A proxy can mangle the body; `statusToCode` still yields the right code, and these
    // guards read `code` precisely so both routes into an ApiError land the same way.
    expect(isUnauthorized(ApiError.fromUnknownErrorResponse(401, '<html>nope</html>'))).toBe(true);
    expect(isForbidden(ApiError.fromUnknownErrorResponse(403, ''))).toBe(true);
  });
});
