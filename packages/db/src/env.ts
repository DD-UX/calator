import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * One driver, two worlds, chosen by environment — and the LOCAL world is the
 * self-sufficient default.
 *
 * With nothing set, this opens `db/calator.db` at the repo root: no account, no env
 * file, no network. `pnpm install && pnpm db:setup && pnpm dev` works on a fresh clone
 * behind a hotel wifi login page, which is the bar a take-home should clear.
 *
 * Turso is reached only when someone deliberately sets `CALATOR_DB_URL`. It exists
 * for the Vercel deploy and for nothing else.
 *
 * **Presence, not truthiness.** An empty string is set. Reading `CALATOR_DB_URL=""`
 * as "unset" is how a misconfigured deploy quietly writes to a local file inside a
 * serverless container and loses every booking at the end of the request.
 */

const HERE = dirname(fileURLToPath(import.meta.url));

/** `packages/db/src` → repo root. */
export const REPO_ROOT = resolve(HERE, '../../..');

export const LOCAL_DB_PATH = resolve(REPO_ROOT, 'db/calator.db');
export const LOCAL_DB_URL = `file:${LOCAL_DB_PATH}`;

export interface DbConfig {
  url: string;
  authToken?: string;
  isLocal: boolean;
}

function present(name: string): string | undefined {
  const value = process.env[name];
  return value === undefined ? undefined : value;
}

/**
 * The Vercel Marketplace integration injects `CALATOR_TURSO_*`. Our own names win, so
 * a deliberate override is never shadowed by a platform-injected one.
 */
function resolveUrl(): string {
  return present('CALATOR_DB_URL') ?? present('CALATOR_TURSO_DATABASE_URL') ?? LOCAL_DB_URL;
}

function resolveAuthToken(): string | undefined {
  return present('CALATOR_DB_AUTH_TOKEN') ?? present('CALATOR_TURSO_AUTH_TOKEN');
}

export function getDbConfig(): DbConfig {
  const url = resolveUrl();
  const authToken = resolveAuthToken();
  const isLocal = url.startsWith('file:');

  // `exactOptionalPropertyTypes` is on: an absent token must be an absent KEY, not a
  // present key holding `undefined`.
  return authToken === undefined ? { url, isLocal } : { url, authToken, isLocal };
}
