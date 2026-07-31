import type { DbConfig } from '../src/env.ts';

/**
 * Which database a script is about to write to is decided by an environment variable,
 * which means it is decided by whatever was in the shell — and being wrong in either
 * direction is expensive.
 *
 * These are the two assertions worth making, and they exist so a script can state its
 * intent instead of trusting that the operator's `export` went the way they thought.
 */

/**
 * For `reset`: refuses anything but the local file. `reset` deletes and rebuilds, so
 * the failure mode is total and a warning is not enough.
 */
export function assertLocal(config: DbConfig): void {
  if (config.isLocal) return;

  console.error(`Refusing to reset a remote database: ${config.url}`);
  console.error('Unset CALATOR_DB_URL to target the local file, or drop it from the Turso dashboard.');
  process.exit(1);
}

/**
 * For the `:remote` variants: refuses the local file.
 *
 * The point is not ceremony. `getDbConfig()` falls back to the local file when
 * `CALATOR_DB_URL` is unset, so a deploy step whose environment did not load would
 * otherwise "succeed" — migrating and seeding a throwaway SQLite file inside the
 * container, reporting green, and leaving the real database untouched.
 */
export function assertRemote(config: DbConfig): void {
  if (!config.isLocal) return;

  console.error(`Expected a remote database, got the local file: ${config.url}`);
  console.error('Set CALATOR_DB_URL (and CALATOR_DB_AUTH_TOKEN) before running a :remote script.');
  process.exit(1);
}

/** `--remote` on the command line is how a script says which of the two it wants. */
export function wantsRemote(argv: readonly string[] = process.argv): boolean {
  return argv.includes('--remote');
}
