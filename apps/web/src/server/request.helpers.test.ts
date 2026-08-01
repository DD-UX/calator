import type { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';

import { readJsonBody } from './request.helpers.ts';

/**
 * A `NextRequest` stub that is only ever asked one question. Building a real one would
 * mean standing up undici's body machinery to prove a `try/catch`.
 */
function requestWith(json: () => Promise<unknown>): NextRequest {
  return { json } as unknown as NextRequest;
}

describe('readJsonBody', () => {
  it('hands back a parsed object', async () => {
    const result = await readJsonBody(requestWith(async () => ({ rating: 5 })));

    expect(result).toEqual({ ok: true, value: { rating: 5 } });
  });

  it('reports failure instead of throwing when the body is not JSON', async () => {
    // The exact failure seen in the wild: an empty body reaches JSON.parse and explodes.
    const result = await readJsonBody(
      requestWith(async () => {
        throw new SyntaxError('Unexpected end of JSON input');
      }),
    );

    expect(result).toEqual({ ok: false });
  });

  it('accepts a JSON value that is not an object', async () => {
    // `"null"` and `"[]"` are valid JSON. Deciding they are the wrong SHAPE is the
    // schema's job, and conflating "unparseable" with "unexpected" here would rob the
    // caller of the field-level issues zod can give them.
    const result = await readJsonBody(requestWith(async () => null));

    expect(result).toEqual({ ok: true, value: null });
  });
});
