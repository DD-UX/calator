import { expect, test } from '@playwright/test';

import { seedSession, visit } from '../fixtures/trip.ts';

/**
 * THE EMPTY STATE, AND THE WAY OUT OF IT.
 *
 * A search that matches nothing is not an error and must not be dressed as one — it is a
 * RESULT, which is why the panel is `role="status"` rather than `role="alert"`. But a
 * result the visitor cannot act on is a cul-de-sac, so the state carries the one control
 * that undoes what caused it. Both halves are asserted here; the second is the one that
 * would quietly rot, because an empty state looks finished long before it is.
 *
 * THE QUERY IS ENTERED THROUGH THE URL, deliberately. Applied search state lives in the
 * URL by design — shareable, back-button-safe — so arriving with `?q=` is not a shortcut
 * around the UI, it IS the interface. It also skips the search box's debounce, which
 * would otherwise make this spec a test of a timer.
 */

test.describe('a search that finds nothing', () => {
  test('says so as a result, and offers the way back', async ({ page, context, baseURL }) => {
    await seedSession(context, baseURL ?? '');

    await visit(page, '/stays?q=qzxwvnothingmatchesthis');

    await expect(page.getByText('No stays found')).toBeVisible();
    await expect(page.getByText(/adjusting your filters/i)).toBeVisible();
    await expect(page.getByText(/^0 stays found$/)).toBeVisible();

    // Nothing to look at, so there had better be nothing to click into either.
    await expect(page.locator('a[href^="/stays/"]')).toHaveCount(0);

    await page.getByRole('button', { name: /clear all filters/i }).click();

    // The results come back...
    await expect(page.locator('a[href^="/stays/"]').first()).toBeVisible();
    await expect(page.getByText('No stays found')).toHaveCount(0);

    // ...and the URL forgets the search, because the URL is where the applied state
    // lives. A grid that refilled while `?q=` stayed in the address bar would hand the
    // next person who opened that link a page that disagrees with its own URL.
    await expect(page).not.toHaveURL(/[?&]q=/);
  });
});
