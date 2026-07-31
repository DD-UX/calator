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

/** Only the part of Storybook's resolved globals this sweep needs to assert on. */
interface GlobalsType {
  a11y?: { manual?: boolean | string };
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
 * Wall-clock allowance per story, used to size the whole sweep's timeout below.
 *
 * Playwright's default is 30 seconds PER TEST, which is a unit-test-shaped number: it
 * assumes a test is one interaction. Each test here navigates, settles and axe-scans
 * every story in the catalogue, so its cost grows with the design system. Measured here:
 * 107 stories in 26.6s, about 0.25s each — which is how the suite came to report 29.7s
 * against a 30s limit. That was never a pass with margin; it was a coin flip landing the
 * same way each time, and a CI runner with less CPU landed it the other way.
 *
 * A fixed larger number would only move the cliff. Budgeting per story means adding
 * components can never quietly walk the suite back into a timeout: the allowance grows
 * with the work.
 *
 * Both rates are recorded because only one of them is the rate that matters, and it is
 * not the convenient one: the GitHub runner sweeps at ~0.73s a story (78s per test),
 * roughly three times slower than this laptop. So 2s buys ~2.7x headroom where the
 * suite actually runs, not the ~8x it appears to buy locally — and it also settles the
 * diagnosis, because 78s against the old 30s limit was never marginal on CI. It could
 * not have passed there. Size this constant against the slower number if it is ever
 * revisited; measuring on a laptop is what produced the original 29.7s-of-30s cliff.
 *
 * The ceiling is still low enough that a story which never settles fails in minutes
 * rather than sitting until the job's 15-minute cap kills it.
 */
const AXE_BUDGET_MS_PER_STORY = 2_000;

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

    // Sized now that the catalogue is known, rather than guessed in the config — which
    // cannot see how many stories there are. Everything before this line is one HTTP GET
    // against a server Playwright has already waited for, so the default 30s covers it.
    test.setTimeout(stories.length * AXE_BUDGET_MS_PER_STORY);

    // Violations are COLLECTED, not thrown on. Failing at the first bad story turns one
    // run into as many runs as there are problems; the repo's gate philosophy is that a
    // single run tells you everything that is wrong.
    const found: ViolationType[] = [];

    for (const [position, story] of stories.entries()) {
      // Only the THEME goes in the URL. `a11y.manual` deliberately does not: URL globals
      // replace a nested value rather than merging into it, so naming `a11y` here
      // overwrites the object set in `preview.tsx` and switches the addon back on — the
      // exact bug this guards against. Verified by hand; do not "improve" it into the URL.
      await page.goto(`/iframe.html?globals=theme:${theme}&id=${story.id}&viewMode=story`);
      await waitForStoryToSettle(page);

      // The sweep must be the only thing running axe on this page, and that is a property of
      // `.storybook/preview.tsx` (`initialGlobals.a11y.manual`) — a file this spec does not
      // own. If it regresses, axe-core's shared singleton lock reports "Axe is already
      // running" from inside `analyze()`: a message naming neither the addon nor the setting,
      // on machines slow enough to lose the race and nowhere else.
      //
      // The resolved GLOBAL is asserted rather than the absence of `window.axe`. Presence was
      // the obvious check and it is worthless: the addon loads axe asynchronously, so reading
      // it moments after render usually finds nothing yet and passes — losing the same race
      // the bug needs, and reporting green for the broken configuration. (Confirmed: with
      // `manual: false` restored, an axe-presence guard did not fire.) The global is resolved
      // synchronously with the story store, so this answers the question at a moment that
      // does not move. `=== true` is exact on purpose — globals arriving via the URL are
      // strings, and `"true"` is not what the addon accepts.
      if (position === 0) {
        const manual = await page.evaluate(
          () =>
            (
              window as unknown as {
                __STORYBOOK_PREVIEW__: {
                  storyStoreValue: { userGlobals: { globals: GlobalsType } };
                };
              }
            ).__STORYBOOK_PREVIEW__.storyStoreValue.userGlobals.globals.a11y?.manual,
        );

        expect(
          manual,
          '@storybook/addon-a11y is set to analyse every story automatically, and this sweep ' +
            'already does that. Both resolve to the same axe-core build and therefore share ' +
            'its single "running" lock, so whichever starts second throws. Restore ' +
            '`initialGlobals.a11y.manual = true` in .storybook/preview.tsx.',
        ).toBe(true);
      }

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
