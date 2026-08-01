import type { NextRequest } from 'next/server';

/**
 * Read a JSON request body without letting a malformed one become a 500.
 *
 * `req.json()` THROWS on an empty or truncated body, and inside `withRoute` a throw is
 * indistinguishable from a crash: the caller gets "An unexpected error occurred" and the
 * logs get a stack trace, for a request that was simply typed wrong. Nothing unexpected
 * happened — somebody sent bytes that are not JSON, which is the one failure an HTTP API
 * should be least surprised by.
 *
 * So the throw is caught here and turned into a value the handler must look at. The
 * distinction it preserves is worth keeping: a body that is not JSON at all cannot be
 * described with per-field `issues`, because there are no fields to point at. That is a
 * different sentence from "your rating must be between 1 and 5", and this is what lets
 * the two stay different.
 */
export type JsonBodyResultType = { ok: true; value: unknown } | { ok: false };

export async function readJsonBody(req: NextRequest): Promise<JsonBodyResultType> {
  try {
    return { ok: true, value: await req.json() };
  } catch {
    /*
     * The error is deliberately swallowed rather than logged. There is exactly one way to
     * get here — the bytes were not JSON — and the handler is about to say so in a 400.
     * A stack trace for `SyntaxError: Unexpected end of JSON input` describes undici's
     * internals, not anything an operator can act on.
     */
    return { ok: false };
  }
}
