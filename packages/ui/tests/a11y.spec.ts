import AxeBuilder from '@axe-core/playwright';
import { test } from '@playwright/test';

/**
 * A11y sweep — axe over every story × both themes.
 *
 * Storybook's index.json enumerates all stories; we fetch it, visit each one in
 * both themes, run axe, and fail on any WCAG A/AA violation. The output names the
 * story, the theme, the rule, and the offending selector so a failure is actionable.
 */

interface StoryIndexEntry {
  id: string;
  title: string;
  name: string;
  importPath: string;
}

interface StoryIndex {
  v: number;
  entries: Record<string, StoryIndexEntry>;
}

const THEMES = ['classic', 'neon'] as const;

test.describe('Accessibility', () => {
  let storyIndex: StoryIndex;

  test.beforeAll(async ({ request }) => {
    const response = await request.get('/index.json');
    storyIndex = await response.json();
  });

  for (const theme of THEMES) {
    test.describe(`Theme: ${theme}`, () => {
      test.beforeEach(async ({ page }) => {
        await page.goto(`/?globals=theme:${theme}`);
      });

      test(`all stories pass axe in ${theme} theme`, async ({ page }) => {
        const entries = Object.values(storyIndex.entries);

        for (const entry of entries) {
          const storyUrl = `/iframe.html?globals=theme:${theme}&id=${entry.id}&viewMode=story`;

          await page.goto(storyUrl);

          await page.waitForLoadState('networkidle');

          const accessibilityScanResults = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
            .analyze();

          const violations = accessibilityScanResults.violations;

          if (violations.length > 0) {
            const violationReport = violations
              .map((violation) => {
                const targets = violation.nodes.map((node) => node.target.join(' > ')).join(', ');
                return `  - ${violation.id} (${violation.impact}): ${violation.description}\n    Selectors: ${targets}`;
              })
              .join('\n');

            throw new Error(
              `Story: ${entry.title} / ${entry.name}\nTheme: ${theme}\n\n${violationReport}`,
            );
          }
        }
      });
    });
  }
});
