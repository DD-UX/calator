import { closeDb, enableForeignKeys, getDb } from '../src/client.ts';
import { getDbConfig } from '../src/env.ts';
import { applySeed } from '../src/seed/apply.ts';
import { buildSeedData, seedToday } from '../src/seed/seed.ts';
import { assertRemote, wantsRemote } from './guards.ts';

/**
 * Wipes the demo data and re-inserts it. Idempotent by construction — `applySeed`
 * clears before it writes — so running it twice leaves the same rows, not twice as
 * many.
 *
 * It does NOT drop tables. `migrate.ts` owns the schema and this owns the contents,
 * which is why re-seeding after a schema change is one command rather than a rebuild.
 */

async function main(): Promise<void> {
  const config = getDbConfig();
  if (wantsRemote()) assertRemote(config);

  const { url, isLocal } = config;

  // Seeding a remote database is a legitimate thing to do once, right after the first
  // deploy, and a catastrophic thing to do by accident. Naming the target is the
  // cheapest guard that still lets the intentional case through.
  if (!isLocal) {
    console.warn(`WARNING: seeding a REMOTE database: ${url}`);
  } else {
    console.log(`Seeding local database: ${url}`);
  }

  await enableForeignKeys();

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
