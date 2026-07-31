import { migrate } from 'drizzle-orm/libsql/migrator';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { DatabaseType } from './client.ts';

/**
 * Two scripts apply migrations — `migrate.ts` and `reset.ts` — and the folder path is
 * the kind of thing that gets fixed in one of them and not the other. One export, one
 * path.
 */

/** `packages/db/src` → `packages/db/migrations`. */
export const MIGRATIONS_FOLDER = join(dirname(fileURLToPath(import.meta.url)), '../migrations');

export async function applyMigrations(db: DatabaseType): Promise<void> {
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
}
