import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createClient, type Client } from '@libsql/client';
import { sql } from 'drizzle-orm';
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql';

import { getDbConfig, localFilePath } from './env.ts';
import * as schema from './schema.ts';

/**
 * The single connection, cached on the module.
 *
 * Next's dev server re-evaluates modules on every change. Creating a client per call
 * would leak a file handle per edit until SQLite refuses to open another one — the
 * classic "works for ten minutes, then EMFILE" bug. Module scope survives the
 * re-evaluation; a function-local would not.
 */

export type DatabaseType = LibSQLDatabase<typeof schema>;

let client: Client | undefined;
let db: DatabaseType | undefined;

export function getDb(): DatabaseType {
  if (db) return db;

  const config = getDbConfig();

  // libSQL creates the file, never the folder above it. `db/` is gitignored, so it is
  // missing on a fresh clone and on CI and present everywhere the app has run once —
  // which is precisely why the suite was green locally and red on the runner. Doing it
  // here rather than in the migrate script covers every entry point: migrate, seed, the
  // route handlers, and the unit tests.
  const filePath = localFilePath(config.url);
  if (filePath !== null) mkdirSync(dirname(filePath), { recursive: true });

  client = createClient(
    config.authToken === undefined
      ? { url: config.url }
      : { url: config.url, authToken: config.authToken },
  );

  db = drizzle(client, { schema });
  return db;
}

/**
 * SQLite ships with foreign keys OFF. Without this every `references()` in
 * `schema.ts` is decorative: an orphaned review inserts happily and the bug surfaces
 * much later as a join that quietly returns nothing.
 *
 * It is a per-connection pragma, so it must be issued after connecting rather than
 * declared once in the schema.
 */
export async function enableForeignKeys(): Promise<void> {
  await getDb().run(sql`PRAGMA foreign_keys = ON`);
}

/** Scripts call this so a CLI process does not hang on an open handle. */
export function closeDb(): void {
  client?.close();
  client = undefined;
  db = undefined;
}
