#!/usr/bin/env node

/**
 * One command from a fresh clone to a running demo: set the database up if it has never
 * been set up, then start the app and the design system together.
 *
 *   pnpm showcase              seed if this is the first run, then dev
 *   pnpm showcase --reseed     throw the demo data away and lay it down again first
 *
 * ## Why this exists next to `db:setup && dev`
 *
 * Because that pair is not safe to re-run. `db:seed` is idempotent BY DELETION — it
 * clears the tables and writes the fixture again — so the second `pnpm db:setup && pnpm
 * dev` silently destroys the booking you made during the first. A reader following the
 * README has no way to know that, and the failure is invisible: the app still works, it
 * just quietly forgot them. `showcase` is the command that can be typed twice.
 *
 * ## What "the first time" means here
 *
 * The presence of the local database file, checked BEFORE anything runs. That is not a
 * proxy for the real question — it cannot tell a seeded database from an empty one — but
 * it is the same signal the repo already relies on: `db/` is gitignored, so the file is
 * absent on every fresh clone and on every CI runner, and present on any machine where
 * this has run once. Asking the better question means opening the database, and the only
 * driver allowed to do that is Drizzle inside `packages/db`; a second SQLite client in a
 * convenience script is a worse trade than a heuristic with a documented hole.
 *
 * The hole: run `pnpm db:migrate` on its own and the file exists while the tables are
 * empty, so `showcase` will not seed. `--reseed` is the way out, and the banner says so.
 *
 * Local only, on purpose. Everything here writes demo data, and `db:seed` against a
 * remote would delete real rows to do it.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Kept in step with `LOCAL_DB_PATH` in `packages/db/src/env.ts`. */
const LOCAL_DB_FILE = join(REPO_ROOT, 'db/calator.db');

const WEB_URL = 'http://localhost:3000';
const STORYBOOK_URL = 'http://localhost:6006';

/**
 * The same names `getDbConfig()` reads, and for the same reason: PRESENCE, not
 * truthiness. `CALATOR_DB_URL=""` is set, and reading it as unset is how a script aimed
 * at a misconfigured remote decides it is safely local.
 */
const REMOTE_URL_VARS = ['CALATOR_DB_URL', 'CALATOR_TURSO_DATABASE_URL'];

function say(message) {
  process.stdout.write(`${message}\n`);
}

function run(label, args) {
  say(`▸ ${label}`);

  const result = spawnSync('pnpm', args, { cwd: REPO_ROOT, stdio: 'inherit' });

  if (result.error) {
    say(`✗ ${label} could not start: ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) {
    say(`✗ ${label} failed`);
    process.exit(result.status ?? 1);
  }
}

function assertLocal() {
  const pointed = REMOTE_URL_VARS.find((name) => process.env[name] !== undefined);
  if (pointed === undefined) return;

  say(`✗ ${pointed} is set, so this shell is pointed at a remote database.`);
  say('  showcase seeds demo data, and seeding replaces every row it touches.');
  say(`  Unset ${pointed} to run the local demo.`);
  process.exit(1);
}

function main() {
  const reseed = process.argv.includes('--reseed');

  assertLocal();

  // Read before migrating: `db:migrate` creates the file, so afterwards every run looks
  // like a repeat run.
  const firstRun = !existsSync(LOCAL_DB_FILE);

  run('database — applying migrations', ['db:migrate']);

  if (firstRun || reseed) {
    run(`database — laying down the demo data${reseed ? ' (--reseed)' : ''}`, ['db:seed']);
  } else {
    say('▸ database — already set up, leaving your data alone (use --reseed to replace it)');
  }

  say('');
  say(`  Călător   ${WEB_URL}`);
  say(`  Storybook ${STORYBOOK_URL}`);
  say('');

  // Hands the terminal over: `dev` is persistent, so this never returns on its own and
  // Ctrl-C belongs to turbo from here.
  run('starting the app and the design system', ['dev']);
}

main();
