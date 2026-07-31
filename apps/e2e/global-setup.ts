import { execFileSync } from 'node:child_process';

/**
 * Puts a known world on disk before the first browser opens.
 *
 * MIGRATE + SEED, NEVER RESET. `db:reset` unlinks `db/calator.db` and starts over, which
 * is the right tool at a terminal and the wrong one here: Playwright's `webServer` may
 * already be up and holding that file open, and SQLite responds to having its file
 * deleted out from under an open handle with `SQLITE_READONLY` — or worse, by carrying on
 * against an inode nothing else can see. The seed is idempotent by deletion, so it reaches
 * the same world in place. That is why this suite never needs the destructive script.
 *
 * The env deletion in `playwright.config.ts` runs at module scope, so by the time this
 * function is called there is no `CALATOR_DB_URL` to inherit and both commands are
 * pointed at the local file by the same defaulting the app uses.
 */
export default function globalSetup() {
  const run = (script: string) =>
    execFileSync('pnpm', ['--filter', 'db', script], {
      cwd: new URL('../..', import.meta.url).pathname,
      stdio: 'inherit',
      // Belt and braces: the config deleted these from this process, but spelling the
      // inherited env out here means a future refactor that moves the deletion cannot
      // quietly re-point the suite at a hosted database.
      env: Object.fromEntries(
        Object.entries(process.env).filter(([key]) => !key.startsWith('CALATOR_')),
      ),
    });

  run('migrate');
  run('seed');
}
