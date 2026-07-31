import { describe, expect, it } from 'vitest';

import { metadata } from './page.tsx';

/**
 * Metadata only — the component itself is an async server component that awaits cookies
 * and may `redirect()`, neither of which jsdom can host. What it renders is covered by
 * `WelcomeMain`'s own spec; what it DECLARES is covered here, because the declaration is
 * the part that silently went wrong.
 */
describe('welcome page metadata', () => {
  it('names the brand itself, because the layout template does not reach this segment', () => {
    // WHY: this page carried a bare `'Welcome'` on the assumption that the root layout's
    // `'%s · Călător'` template would add the brand. It does not: a template applies to
    // CHILD segments of the layout that declares it, and `app/page.tsx` is the same
    // segment as `app/layout.tsx`. The one screen whose whole job is to introduce the
    // brand was the one tab that never said it.
    expect(metadata.title).toBe('Welcome · Călător');
  });

  it('spells the brand with its diacritic, as rendered text always does', () => {
    // AGENTS.md: never strip the diacritic in rendered UI — and a tab title is UI. The
    // ASCII slug `calator` belongs to identifiers and URLs, not to anything a reader sees.
    expect(metadata.title).toContain('Călător');
    expect(metadata.title).not.toContain('Calator');
  });

  it('describes the gate for a crawler that has no session to redirect', () => {
    expect(metadata.description).toBeTruthy();
  });
});
