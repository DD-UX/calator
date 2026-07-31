import { closeDb, enableForeignKeys, getDb } from '../src/client.ts';
import { getDbConfig } from '../src/env.ts';
import { applyMigrations } from '../src/migrate.ts';
import { assertRemote, wantsRemote } from './guards.ts';

/**
 * Applies committed migrations. Safe to run repeatedly — drizzle records what it has
 * already applied, so this is the "bring my database up to date" command rather than a
 * "recreate it" one. `reset.ts` is the destructive sibling, and it is separate on
 * purpose.
 */

async function main(): Promise<void> {
  const config = getDbConfig();
  if (wantsRemote()) assertRemote(config);

  const { url, isLocal } = config;
  console.log(`Migrating ${isLocal ? 'local' : 'remote'} database: ${url}`);

  await enableForeignKeys();
  await applyMigrations(getDb());

  console.log('Migrations applied.');
}

try {
  await main();
} finally {
  // Without this a libSQL handle keeps the event loop alive and the CLI hangs after
  // printing success, which reads as "it failed" to anyone watching.
  closeDb();
}
