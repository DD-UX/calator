import { expect, test } from '@playwright/test';

import { seedSession, visit } from '../fixtures/trip.ts';

/**
 * THE THEME SURVIVES A FULL PAGE LOAD, AND THE SERVER IS THE ONE THAT REMEMBERS.
 *
 * The preference lives in a cookie rather than in `localStorage` for exactly one reason:
 * storage is client-only, so a server that cannot read it must guess, paint the guess,
 * and be corrected — a full-screen flash of the wrong palette on every navigation for
 * anyone who chose the other theme. A cookie rides along with the document request, so
 * the HTML arrives already correct.
 *
 * WHICH IS WHY THIS SPEC FETCHES RAW HTML AT THE END. Asserting `data-theme="neon"` on a
 * reloaded page proves the theme is right EVENTUALLY — a client-side script that flipped
 * the attribute after hydration would pass that assertion while still flashing. The only
 * evidence that separates "no flash" from "a flash too quick to catch" is the bytes the
 * server sent. `page.request` shares the browser context's cookie jar, so this is the
 * same request the browser would make, minus the rendering.
 */

test.describe('theme preference', () => {
  test('persists across a reload, and arrives already applied in the server HTML', async ({
    page,
    context,
    baseURL,
  }) => {
    await seedSession(context, baseURL ?? '');
    await visit(page, '/stays');

    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'classic');

    // The label names the ACTION, not the state — "Switch to neon theme" is what pressing
    // it does, which is what a screen-reader user needs to hear before pressing it.
    await page.getByRole('button', { name: 'Switch to neon theme' }).click();

    await expect(html).toHaveAttribute('data-theme', 'neon');
    await expect(page.getByRole('button', { name: 'Switch to classic theme' })).toBeVisible();

    const themeCookie = (await context.cookies()).find((c) => c.name === 'calator_theme');
    expect(themeCookie?.value).toBe('neon');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(html).toHaveAttribute('data-theme', 'neon');

    const document = await page.request.get('/stays');
    expect(document.status()).toBe(200);
    expect(await document.text()).toContain('data-theme="neon"');
  });
});
