import { mkdirSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';

import { closeDb, enableForeignKeys, getDb } from '../src/client.ts';
import { getDbConfig, LOCAL_DB_PATH } from '../src/env.ts';
import { applyMigrations } from '../src/migrate.ts';
import { applySeed } from '../src/seed/apply.ts';
import { buildSeedData, seedToday } from '../src/seed/seed.ts';
import { assertLocal } from './guards.ts';

/**
 * Deletes the local database file and rebuilds it: migrate, then seed.
 *
 * This is the escape hatch for a database that has drifted — a half-applied migration,
 * a hand-edited row, an experiment. It is a separate command from `migrate` because
 * "bring me up to date" and "throw it away and start over" should never be one keystroke
 * apart by accident.
 */

/**
 * SQLite in WAL mode keeps its recent writes in `-wal` and its index in `-shm`. Removing
 * only the `.db` leaves those behind, and the next connection replays them into a file
 * that was supposed to be brand new.
 */
function removeDatabaseFiles(): void {
  for (const suffix of ['', '-wal', '-shm']) {
    rmSync(`${LOCAL_DB_PATH}${suffix}`, { force: true });
  }
}

async function main(): Promise<void> {
  const config = getDbConfig();

  // `migrate` and `seed` may point at Turso because there is a real reason to run them
  // there. There is no real reason to run *this* there, and the failure mode is
  // unrecoverable — so it is a hard exit, not a warning someone can talk past.
  assertLocal(config);

  const { url } = config;

  // Nothing has opened a handle yet — `getDb()` is lazy — so the file is safe to unlink.
  // Deleting it out from under a live connection is how you get a client happily writing
  // to an inode nothing can read.
  removeDatabaseFiles();
  mkdirSync(dirname(LOCAL_DB_PATH), { recursive: true });
  console.log(`Reset ${url}`);

  await enableForeignKeys();
  await applyMigrations(getDb());
  console.log('Migrations applied.');

  const today = seedToday();
  const counts = await applySeed(getDb(), buildSeedData(today));
  console.log(`Seeded relative to ${today}:`);
  for (const [table, count] of Object.entries(counts)) {
    console.log(`  ${table.padEnd(14)} ${count}`);
  }
}

try {
  await main();
} finally {
  closeDb();
}
