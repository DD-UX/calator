import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/**
 * The design system's accessibility as a command with an exit code, rather than a claim
 * in a comment: axe over every story, in both themes, failing on any WCAG A/AA violation.
 *
 * Both themes are swept because they are different palettes over the same markup — a
 * contrast regression in neon is invisible to a classic-only run, and neon is the half
 * with glows and near-black surfaces, so it is the half more likely to drift.
 */

/** `index.json` also carries `docs` entries, which are pages about stories, not stories. */
interface StoryIndexEntryType {
  id: string;
  title: string;
  name: string;
  type: 'story' | 'docs';
}

interface StoryIndexType {
  v: number;
  entries: Record<string, StoryIndexEntryType>;
}

interface ViolationType {
  story: string;
  theme: string;
  rule: string;
  impact: string;
  help: string;
  targets: string;
}

const THEMES = ['classic', 'neon'] as const;
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

for (const theme of THEMES) {
  test(`every story passes axe in the ${theme} theme`, async ({ page, request }) => {
    const index: StoryIndexType = await (await request.get('/index.json')).json();
    const stories = Object.values(index.entries).filter((entry) => entry.type === 'story');

    expect(
      stories.length,
      'Storybook reported no stories — the sweep would pass vacuously',
    ).toBeGreaterThan(0);

    // Violations are COLLECTED, not thrown on. Failing at the first bad story turns one
    // run into as many runs as there are problems; the repo's gate philosophy is that a
    // single run tells you everything that is wrong.
    const found: ViolationType[] = [];

    for (const story of stories) {
      await page.goto(`/iframe.html?globals=theme:${theme}&id=${story.id}&viewMode=story`);
      await page.locator('#storybook-root').waitFor({ state: 'attached' });

      const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();

      for (const violation of violations) {
        found.push({
          story: `${story.title} / ${story.name}`,
          theme,
          rule: violation.id,
          impact: violation.impact ?? 'unknown',
          help: violation.help,
          targets: violation.nodes.map((node) => node.target.join(' > ')).join(', '),
        });
      }
    }

    const report = found
      .map(
        (violation) =>
          `  ${violation.story} [${violation.theme}]\n` +
          `    ${violation.rule} (${violation.impact}) — ${violation.help}\n` +
          `    ${violation.targets}`,
      )
      .join('\n\n');

    expect(
      found,
      `${found.length} accessibility violation(s) across ${stories.length} stories:\n\n${report}\n`,
    ).toEqual([]);
  });
}
