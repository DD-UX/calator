import type { Page } from '@playwright/test';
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

/**
 * Wait until the story is on screen AND has stopped moving, because accessibility is a
 * property of the resting state and axe reads whatever frame it is handed.
 *
 * Two separate mistakes were being made here, and each hid the other.
 *
 * 1. Waiting on `#storybook-root` being ATTACHED proved nothing: Storybook ships that
 *    element inside `iframe.html`, so it exists before a single component has mounted.
 *    axe swept an empty document, found nothing, and the sweep passed by looking at
 *    nothing. `sb-show-main` is the class the preview sets once the story has actually
 *    rendered — the framework's own "done" signal rather than a guessed timeout.
 * 2. Even once rendered, Dialog and Sheet are mid-fade. axe folds ancestor opacity into
 *    its contrast maths, so an overlay caught at `opacity: 0.2` reports every string
 *    inside it as a contrast failure — in a different subset of stories each run.
 *
 * Settling is done by observation rather than by a magic number: wait for every FINITE
 * animation to finish, then for inline styles to stop changing across frames. The
 * infinite ones are excluded on purpose — `Skeleton`'s `animate-pulse` never finishes,
 * and a helper that waited for it would hang forever. It is also safe to exclude: it
 * animates opacity on a decorative block with no text in it.
 *
 * Inline style is the right thing to compare because Motion writes there; CSS keyframes
 * do not, so a pulsing skeleton reads as stable while a fading dialog reads as moving.
 */
async function waitForStoryToSettle(page: Page) {
  await page.waitForFunction(() => {
    const body = document.body;
    return (
      body.classList.contains('sb-show-main') && !body.classList.contains('sb-show-preparing-story')
    );
  });

  await page.waitForFunction(
    () => {
      const stillRunning = document.getAnimations().some((animation) => {
        const iterations = animation.effect?.getTiming().iterations;
        return iterations !== Infinity && animation.playState === 'running';
      });
      if (stillRunning) {
        return false;
      }

      const frame = window as Window & { settleSample?: string; settleFrames?: number };
      const sample = Array.from(document.querySelectorAll('body *'))
        .map((element) => (element as HTMLElement).style.cssText)
        .join(';');
      frame.settleFrames = frame.settleSample === sample ? (frame.settleFrames ?? 0) + 1 : 0;
      frame.settleSample = sample;
      return frame.settleFrames >= 2;
    },
    null,
    { polling: 'raf' },
  );
}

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
      await waitForStoryToSettle(page);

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
