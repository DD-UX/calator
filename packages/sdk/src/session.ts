import type { EnterSessionResponseType } from '@calator/schemas/api';
import { EnterSessionResponseSchema, LeaveSessionResponseSchema } from '@calator/schemas/api';

import { request } from './request.ts';

/**
 * `POST /api/session` — enter as the demo user.
 *
 * No arguments, deliberately: the caller does not get to say who it becomes. The server
 * owns that decision and reports it back, which is why this returns a user rather than an
 * acknowledgement — the welcome gate renders the name and avatar it receives.
 *
 * The cookie the server sets is `httpOnly`, so nothing in this package can read it. That
 * is the intended shape: identity is something the browser carries, not something the
 * client authors.
 */
export async function enterSession(signal?: AbortSignal): Promise<EnterSessionResponseType> {
  const requestOptions: { method: 'POST'; signal?: AbortSignal } = { method: 'POST' };
  if (signal !== undefined) {
    requestOptions.signal = signal;
  }

  return request('/session', EnterSessionResponseSchema, requestOptions);
}

/**
 * `DELETE /api/session` — leave.
 *
 * Idempotent and 204, so there is nothing to return. Leaving does not lock anyone out —
 * the server falls back to the demo user by design — it returns the app to its first-run
 * state so the welcome gate is reachable again.
 */
export async function leaveSession(signal?: AbortSignal): Promise<void> {
  const requestOptions: { method: 'DELETE'; signal?: AbortSignal } = { method: 'DELETE' };
  if (signal !== undefined) {
    requestOptions.signal = signal;
  }

  await request('/session', LeaveSessionResponseSchema, requestOptions);
}
