import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

import { seedSession, visit } from '../fixtures/trip.ts';

/**
 * ONE HEART, FOUR SURFACES, AND THE BACK BUTTON.
 *
 * Favouriting is the only mutation in this app whose result is drawn in four places at
 * once — the card on `/stays`, the heart on the details page, the header's count, and the
 * `/favorites` list itself. Four readers of one fact is four chances for them to disagree,
 * and the disagreement is invisible in a unit test: each component is correct about the
 * store it was handed, and the bug lives in whether that store was refreshed at all.
 *
 * THE BACK BUTTON IS THE POINT. Un-favouriting on `/favorites` and returning to `/stays`
 * is the exact motion that a cached list survives: the grid re-renders from whatever the
 * client kept, the heart comes back filled, and the visitor is told they still love
 * something they just let go of. So the loop is walked twice — once client-side through
 * history, once as a cold visit — because those two paths reach the grid through different
 * code and only one of them talks to the server.
 *
 * THE COUNT IS READ, NOT ASSUMED. The seed gives Maya favourites already, and re-seeding
 * moves the number, so the spec captures whatever it finds and asserts the DELTA. A spec
 * that hardcoded 6 would pass until the seed's story changed and then fail for a reason
 * that has nothing to do with reconciliation.
 */

/** The header's favourites entry, whose accessible name carries the live count. */
function favoritesLink(page: Page): Locator {
  return page.locator('[aria-label^="Favorites ("]');
}

/** The count the header is currently claiming. */
async function favoritesCount(page: Page): Promise<number> {
  const label = await favoritesLink(page).getAttribute('aria-label');
  const digits = label?.match(/\((\d+)\)/)?.[1];

  if (digits === undefined) throw new Error(`The favorites entry is not counting: "${label}"`);

  return Number(digits);
}

/** Waits for the header to settle on a number, so the assertion is not racing the fetch. */
async function expectCount(page: Page, expected: number): Promise<void> {
  await expect(favoritesLink(page)).toHaveAttribute('aria-label', `Favorites (${expected})`);
}

test.describe('a favourite that is let go of', () => {
  test('stays let go of, through history and through a cold visit', async ({
    page,
    context,
    baseURL,
  }) => {
    await seedSession(context, baseURL ?? '');
    await visit(page, '/stays');

    await expect(favoritesLink(page)).toBeVisible();
    const before = await favoritesCount(page);

    // A stay this user does NOT already love — the seed decides which, so the spec asks.
    const saveHeart = page.locator('[aria-pressed="false"][aria-label^="Save "]').first();
    await expect(saveHeart).toBeVisible();

    const name = (await saveHeart.getAttribute('aria-label'))
      ?.replace(/^Save /, '')
      .replace(/ to favourites$/, '');

    if (name === undefined) throw new Error('A heart with no stay in its label');

    await saveHeart.click();

    // The card's own heart flips, and the header agrees with it immediately — the count is
    // not something you have to reload to be told.
    await expect(page.locator(`[aria-label="Remove ${name} from favourites"]`)).toBeVisible();
    await expectCount(page, before + 1);

    // Into the list the header is counting, the way a visitor gets there.
    await favoritesLink(page).click();
    await expect(page).toHaveURL(/\/favorites$/);

    const listedHeart = page.locator(`[aria-label="Remove ${name} from favourites"]`);
    await expect(listedHeart).toBeVisible();

    // Let it go from HERE — a different surface than the one that saved it.
    await listedHeart.click();

    await expect(listedHeart).toHaveCount(0);
    await expectCount(page, before);

    // Back through history: the grid must not restore a heart from a list it cached.
    await page.goBack();
    await expect(page).toHaveURL(/\/stays$/);

    await expect(page.locator(`[aria-label="Save ${name} to favourites"]`)).toBeVisible();
    await expectCount(page, before);

    // And cold, from the server, in case history was merely lucky.
    await visit(page, '/stays');

    await expect(page.locator(`[aria-label="Save ${name} to favourites"]`)).toBeVisible();
    await expectCount(page, before);
  });
});
