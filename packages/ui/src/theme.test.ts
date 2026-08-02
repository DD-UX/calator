import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { DISABLED_CUSTOM, DISABLED_NATIVE } from './lib/disabled.ts';

// Resolved from the package root rather than `import.meta.url`: these specs run in the
// jsdom environment, where `import.meta.url` is an http:// URL and not a file path.
const themeCss = readFileSync(resolve(process.cwd(), 'src/theme.css'), 'utf8');

/**
 * A stylesheet cannot assert anything about itself, and jsdom does not apply Tailwind, so
 * this reads the source. It is a coarse instrument — it proves the rule is WRITTEN, not
 * that a browser honours it — but it pins the thing that actually went missing.
 *
 * The pointer disappeared from every control in the product without a single file being
 * edited: Tailwind v4's preflight simply stopped setting it, and nothing in the repo had
 * ever said it wanted one. A silent dependency-driven regression is exactly the kind a
 * test earns its keep on, because the next one arrives the same way — quietly, in a
 * changelog nobody read.
 */
describe('theme.css — pressable things look pressable', () => {
  it('gives buttons a pointer, which Tailwind v4 no longer does', () => {
    expect(themeCss).toMatch(/button:not\(:disabled\)/);
    expect(themeCss).toMatch(/cursor:\s*pointer/);
  });

  it('covers elements that only claim the role', () => {
    expect(themeCss).toMatch(/\[role='button'\]:not\(:disabled\)/);
  });

  it('leaves disabled controls to the shared disabled treatment', () => {
    // Both halves have to agree or a dead button gets a hand: the rule must exclude
    // `:disabled`, and `lib/disabled.ts` must be the one saying what replaces it.
    expect(themeCss).not.toMatch(/^\s*button\s*\{/m);
    expect(DISABLED_NATIVE).toContain('disabled:cursor-not-allowed');
    expect(DISABLED_CUSTOM).toContain('data-[disabled]:cursor-not-allowed');
  });

  it('does not claim anchors, which the user agent already handles', () => {
    // An `<a href>` is a pointer everywhere by default. Adding it here would also catch
    // anchors WITHOUT an href — text that looks clickable and is not.
    expect(themeCss).not.toMatch(/^\s*a(:not)?[^\w-]*\{/m);
  });
});
