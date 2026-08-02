import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Copies the built Storybook into `apps/web/public/` so the deploy can serve it.
 *
 * WHY THIS HANGS OFF `web`'s BUILD AND NOT A TURBO `^build` EDGE. Vercel's Root Directory
 * is a dashboard setting this repo cannot see, and the two plausible values run different
 * commands: the repo root runs `turbo run build` (which would honour a dependency edge),
 * `apps/web` runs this workspace's own `build` script (which would not). Hooking the one
 * script that fires under BOTH is the only wiring that does not depend on a setting no
 * file here can assert. It also means `packages/ui` keeps a single Storybook entry point
 * rather than growing a second `build` script that means something different.
 *
 * WHY IT REUSES AN EXISTING BUILD RATHER THAN ALWAYS REBUILDING. `apps/e2e` runs
 * `pnpm --filter web build` before every browser suite (playwright.config.ts), so an
 * unconditional `storybook build` here would tax every e2e run with a full Vite build of
 * a design system the suite never opens. Reusing costs correctness only where the output
 * is stale, and that cannot happen where it matters: CI and Vercel start from a clean
 * clone with no `storybook-static` at all, so they always build fresh. Locally, a
 * `pnpm --filter ui build-storybook` refreshes it whenever the stories have moved on.
 *
 * A FAILED STORYBOOK BUILD FAILS THE WEB BUILD, deliberately. The alternative — warn and
 * ship without it — deploys a `/design-system` route whose iframe 404s, which is the kind of
 * half-shipped feature that reads as an oversight rather than a cut. The cost is real and
 * worth naming: a broken story can block an app deploy. That trade is acceptable here
 * because Storybook already gates `pnpm test:a11y`, so a Storybook that cannot build is
 * already a red tree, not a surprise discovered at deploy time.
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const WEB_DIR = join(HERE, '..');
const REPO_ROOT = join(WEB_DIR, '..', '..');

const SOURCE = join(REPO_ROOT, 'packages', 'ui', 'storybook-static');
const DESTINATION = join(WEB_DIR, 'public', 'storybook');

/** The entry file, not the directory: an empty directory left by a failed build is not a build. */
const SOURCE_ENTRY = join(SOURCE, 'index.html');

function buildStorybook() {
  console.log('[embed-storybook] no build found, running `storybook build` in packages/ui…');

  const result = spawnSync('pnpm', ['--filter', '@calator/ui', 'build-storybook'], {
    cwd: REPO_ROOT,
    stdio: 'inherit',
    // `shell` on Windows only; on POSIX it would re-parse the args we already split.
    shell: process.platform === 'win32',
  });

  if (result.status !== 0) {
    console.error('[embed-storybook] `storybook build` failed — see the output above.');
    process.exit(result.status ?? 1);
  }
}

if (!existsSync(SOURCE_ENTRY)) {
  buildStorybook();
}

if (!existsSync(SOURCE_ENTRY)) {
  console.error(`[embed-storybook] expected a Storybook build at ${SOURCE_ENTRY}, found none.`);
  process.exit(1);
}

/*
 * Replaced wholesale rather than merged. Storybook fingerprints its assets, so a merge
 * would accumulate every chunk from every previous build — megabytes of files nothing
 * references, uploaded to the deploy on every push.
 */
rmSync(DESTINATION, { recursive: true, force: true });
mkdirSync(dirname(DESTINATION), { recursive: true });
cpSync(SOURCE, DESTINATION, { recursive: true });

console.log(`[embed-storybook] embedded ${SOURCE} → ${DESTINATION}`);
