/**
 * The identity cookie's name, stated once for both sides of the wire.
 *
 * `src/server/identity.helpers.ts` reads it and `POST /api/session` writes it; this
 * constant is what stops those two from drifting into a state where the gate sets a
 * cookie nothing reads.
 *
 * Underscore rather than a colon: a cookie name is an RFC 6265 token, and `:` is a
 * separator — the same reason `calator_theme` is spelled the way it is.
 */
export const SESSION_COOKIE = 'calator_user';

/**
 * Thirty days. Long enough that the demo survives being left open over a weekend, short
 * enough that a stale identity eventually resolves back to the demo user on its own.
 */
export const SESSION_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
