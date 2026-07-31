import { enableForeignKeys, getDb } from '@calator/db/client';

/**
 * Gets the database connection with foreign keys enabled.
 *
 * SQLite ships with foreign keys OFF. Without this every `references()` in the schema is
 * decorative: an orphaned review inserts happily and the bug surfaces later as a join
 * that quietly returns nothing.
 *
 * This helper is called once per route handler, before any queries. It must live in lib/
 * rather than directly in route handlers to keep the FK pragma centralized.
 *
 * @internal Only route handlers (src/app/api/**) should call this.
 */
export async function getDbWithForeignKeys() {
  await enableForeignKeys();
  return getDb();
}
