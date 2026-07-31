import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * A package-wide invariant, not a component test — which is why it sits at the root of
 * `src/` rather than beside any one component.
 *
 * THE BUG THIS EXISTS TO PREVENT:
 * `'use client'` is inherited. A module that uses client features but omits the directive
 * works perfectly for as long as every importer happens to be a client component — the
 * boundary is simply drawn one level up. Nothing fails, nothing warns, and the kit's own
 * Storybook and unit tests (both wholly client-side) cannot see the omission at all.
 *
 * Then one server component imports it. `Button.tsx` calls `motion.create()` at module
 * scope, so the moment `app/not-found.tsx` — a server component, correctly — imported it,
 * module evaluation in the RSC graph threw and every 404 in the app became a 500.
 *
 * A unit test that renders a component cannot catch this: jsdom has no RSC graph. The
 * only way to hold the line is to read the source and check the declaration, so that is
 * what this does.
 */

/**
 * `process.cwd()`, not `import.meta.url`: Vite rewrites module URLs to server-root-
 * relative paths during transform, so `import.meta.url` here resolves to `/src/…` — the
 * filesystem root, not the package. Vitest always runs with the workspace root as cwd.
 */
const SRC_DIR = join(process.cwd(), 'src');

/** Signals that a module cannot be evaluated or rendered on the server. */
const CLIENT_FEATURE_PATTERNS = [
  // `motion.create(...)` and `motion.*` elements are client-only, and this kit's motion
  // vocabulary is imported from exactly one place.
  /from 'motion\/react'/,
  // Any React hook. Hooks do not run in the RSC graph; `useId` is a hook like the rest.
  /import \{[^}]*\buse[A-Z][^}]*\} from 'react'/,
] as const;

/**
 * `src/test/` holds helpers for the kit's own specs and never ships inside a bundle, so
 * the directive would be noise there. Stories are compiled by Storybook, which is a
 * client-only environment by construction — there is no server to cross into.
 */
const EXEMPT_PATTERN = /(^test\/|\.test\.tsx?$|\.stories\.tsx$)/;

function collectSourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);

    if (entry.isDirectory()) return collectSourceFiles(full);

    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

describe('client boundary declarations', () => {
  const modules = collectSourceFiles(SRC_DIR)
    .map((path) => ({ path: relative(SRC_DIR, path), source: readFileSync(path, 'utf8') }))
    .filter(({ path }) => !EXEMPT_PATTERN.test(path));

  it('finds modules to check, so a broken walk cannot pass as a clean sweep', () => {
    // Without this, a bad glob or a moved directory turns the assertion below into
    // `expect([]).toEqual([])` — a green test that checks nothing.
    expect(modules.length).toBeGreaterThan(10);
  });

  it('detects client features where they demonstrably exist', () => {
    // The assertion below is `expect([]).toEqual([])` on a green tree, so it proves
    // nothing about the detection itself. This pins the regexes to a module everyone can
    // verify by eye: Button imports `motion/react` and is the one that actually broke.
    const detected = modules
      .filter(({ source }) => CLIENT_FEATURE_PATTERNS.some((pattern) => pattern.test(source)))
      .map(({ path }) => path);

    expect(detected).toContain(join('components', 'Button', 'Button.tsx'));
    expect(detected).toContain(join('hooks', 'useDelayedFlag.ts'));
  });

  it("declares 'use client' in every module that uses client features", () => {
    const undeclared = modules
      .filter(({ source }) => CLIENT_FEATURE_PATTERNS.some((pattern) => pattern.test(source)))
      .filter(({ source }) => !source.startsWith("'use client';"))
      .map(({ path }) => path);

    // Listing the paths rather than asserting a boolean: when this fails, the failure
    // message should be the fix list.
    expect(undeclared).toEqual([]);
  });

  it('keeps the directive on the first line, where every bundler agrees it counts', () => {
    // Leading comments are legal before a directive per the spec, but toolchains have
    // historically disagreed. The kit puts the directive first and the rationale after —
    // no bundler has an opinion about that ordering.
    const misplaced = modules
      .filter(({ source }) => source.includes("'use client';"))
      .filter(({ source }) => !source.startsWith("'use client';"))
      .map(({ path }) => path);

    expect(misplaced).toEqual([]);
  });
});
