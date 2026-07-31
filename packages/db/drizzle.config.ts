import { defineConfig } from 'drizzle-kit';

import { getDbConfig } from './src/env.ts';

/**
 * drizzle-kit reads this to diff `schema.ts` against the migration history.
 *
 * Migrations are **generated and committed**, never pushed straight to a database.
 * `drizzle-kit push` is convenient right up to the moment two people have different
 * ideas of what the schema is and neither can say when it changed.
 */
const config = getDbConfig();

export default defineConfig({
  dialect: 'turso',
  schema: './src/schema.ts',
  out: './migrations',
  dbCredentials: config.authToken === undefined ? { url: config.url } : config,
  // Ask before anything destructive; a migration that silently drops a column is a
  // migration nobody reviews closely enough.
  strict: true,
  verbose: true,
});
