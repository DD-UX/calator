import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { API_ERROR_CODE } from '@calator/schemas/api';

import { ApiError } from './errors.ts';
import { getApiBase, request, setApiBase } from './request.ts';

describe('request', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset to default before each test.
    setApiBase('/api');
  });

  it('should make a GET request and parse a successful response', async () => {
    const mockData = { id: '123', name: 'Test Stay' };
    const schema = z.object({ id: z.string(), name: z.string() });

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      text: vi.fn().mockResolvedValue(JSON.stringify(mockData)),
    });

    const result = await request('/stays/123', schema);

    expect(globalThis.fetch).toHaveBeenCalledWith(
      '/api/stays/123',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(result).toEqual(mockData);
  });

  it('should make a POST request with a body', async () => {
    const mockInput = { rating: 5, body: 'Great place!' };
    const mockResponse = {
      outcome: 'published',
      review: { id: 'r1', rating: 5, body: 'Great place!' },
    };
    const schema = z.object({
      outcome: z.literal('published'),
      review: z.object({ id: z.string(), rating: z.number(), body: z.string() }),
    });

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      headers: new Headers(),
      text: vi.fn().mockResolvedValue(JSON.stringify(mockResponse)),
    });

    const result = await request('/stays/123/reviews', schema, {
      method: 'POST',
      body: mockInput,
    });

    expect(globalThis.fetch).toHaveBeenCalledWith(
      '/api/stays/123/reviews',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mockInput),
      }),
    );
    expect(result).toEqual(mockResponse);
  });

  it('should throw ApiError when the response is missing a required field', async () => {
    const schema = z.object({ id: z.string(), name: z.string() });

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      // Missing 'name' field.
      text: vi.fn().mockResolvedValue(JSON.stringify({ id: '123' })),
    });

    await expect(request('/stays/123', schema)).rejects.toThrow(ApiError);

    try {
      await request('/stays/123', schema);
    } catch (error) {
      if (error instanceof ApiError) {
        expect(error.code).toBe('unprocessable');
        expect(error.message).toBe('Response did not match the expected schema.');
        expect(error.issues).toBeDefined();
      } else {
        throw new Error('Expected ApiError');
      }
    }
  });

  it('should throw ApiError with server code/message on a 404 matching ApiErrorSchema', async () => {
    const schema = z.object({ id: z.string() });

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      headers: new Headers(),
      text: vi.fn().mockResolvedValue(
        JSON.stringify({
          error: 'Stay not found',
          code: API_ERROR_CODE.not_found,
        }),
      ),
    });

    await expect(request('/stays/unknown', schema)).rejects.toThrow(ApiError);

    try {
      await request('/stays/unknown', schema);
    } catch (error) {
      if (error instanceof ApiError) {
        expect(error.status).toBe(404);
        expect(error.code).toBe('not_found');
        expect(error.message).toBe('Stay not found');
      } else {
        throw new Error('Expected ApiError');
      }
    }
  });

  it('should throw ApiError with server issues on a 400 with field errors', async () => {
    const schema = z.object({ id: z.string() });

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      headers: new Headers(),
      text: vi.fn().mockResolvedValue(
        JSON.stringify({
          error: 'Validation failed',
          code: API_ERROR_CODE.bad_request,
          issues: {
            formErrors: [],
            fieldErrors: {
              rating: ['Must be between 1 and 5'],
            },
          },
        }),
      ),
    });

    try {
      await request('/reviews', schema, { method: 'POST', body: { rating: 6 } });
    } catch (error) {
      if (error instanceof ApiError) {
        expect(error.status).toBe(400);
        expect(error.code).toBe('bad_request');
        expect(error.fieldErrors()).toEqual({ rating: ['Must be between 1 and 5'] });
      } else {
        throw new Error('Expected ApiError');
      }
    }
  });

  it('should throw ApiError on a 409 conflict (dates taken scenario)', async () => {
    const schema = z.object({ id: z.string() });

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 409,
      headers: new Headers(),
      text: vi.fn().mockResolvedValue(
        JSON.stringify({
          error: 'These dates are no longer available',
          code: API_ERROR_CODE.conflict,
        }),
      ),
    });

    try {
      await request('/bookings', schema, { method: 'POST', body: {} });
    } catch (error) {
      if (error instanceof ApiError) {
        expect(error.status).toBe(409);
        expect(error.code).toBe('conflict');
        expect(error.message).toBe('These dates are no longer available');
      } else {
        throw new Error('Expected ApiError');
      }
    }
  });

  it('should throw ApiError with synthesized code when the error body is not JSON', async () => {
    const schema = z.object({ id: z.string() });

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 502,
      headers: new Headers(),
      text: vi.fn().mockResolvedValue('<html>Bad Gateway</html>'),
    });

    try {
      await request('/stays/123', schema);
    } catch (error) {
      if (error instanceof ApiError) {
        expect(error.status).toBe(502);
        expect(error.code).toBe('internal');
        expect(error.message).toBe('<html>Bad Gateway</html>');
      } else {
        throw new Error('Expected ApiError');
      }
    }
  });

  it('should wrap a network error in ApiError', async () => {
    const schema = z.object({ id: z.string() });

    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Failed to fetch'));

    try {
      await request('/stays/123', schema);
    } catch (error) {
      if (error instanceof ApiError) {
        expect(error.status).toBe(0);
        expect(error.code).toBe('internal');
        expect(error.message).toContain('Network error');
      } else {
        throw new Error('Expected ApiError');
      }
    }
  });

  it('should handle 204 No Content responses', async () => {
    const schema = z.void();

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
      headers: new Headers({ 'Content-Length': '0' }),
      text: vi.fn().mockResolvedValue(''),
    });

    const result = await request('/favorites/123', schema, { method: 'DELETE' });
    expect(result).toBeUndefined();
  });

  it('should support AbortSignal pass-through', async () => {
    const schema = z.object({ id: z.string() });
    const controller = new AbortController();

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      text: vi.fn().mockResolvedValue(JSON.stringify({ id: '123' })),
    });

    await request('/stays/123', schema, { signal: controller.signal });

    expect(globalThis.fetch).toHaveBeenCalledWith(
      '/api/stays/123',
      expect.objectContaining({ signal: controller.signal }),
    );
  });

  it('should allow overriding the base URL', () => {
    setApiBase('http://localhost:3000/api');
    expect(getApiBase()).toBe('http://localhost:3000/api');

    setApiBase('/api');
    expect(getApiBase()).toBe('/api');
  });
});
