import { expect, test } from '@playwright/test';

import { chooseTrip, reserveLink } from '../fixtures/booking-ui.ts';
import { findFreeWindow, firstStay, seedSession, visit } from '../fixtures/trip.ts';

/**
 * THE GOLDEN PATH, walked the way a visitor walks it.
 *
 * Search → a card → real dates off the real calendar → Reserve → checkout → a confirmed
 * booking that survives a refresh. Nothing here is short-circuited: the dates are tapped
 * in the picker rather than pushed into the URL, because the URL round-trip is not the
 * part that broke — the calendar's reachability was, and a spec that navigates straight
 * to `?checkIn=…` cannot see that.
 *
 * IT RUNS IN BOTH PROJECTS ON PURPOSE. The details page has two layouts, and the bug this
 * app actually shipped existed only in one of them: the fields were desktop-only, so on a
 * phone this exact walk had no next step. `chooseTrip` drives whichever shape is live, so
 * "the golden path works" is asserted about the product, not about a viewport.
 */

test.describe('the golden path', () => {
  test('search → details → dates → checkout → a confirmed booking', async ({
    page,
    context,
    request,
    baseURL,
  }) => {
    await seedSession(context, baseURL ?? '');

    // The stay and the window come from the API, so the spec and the page are looking at
    // the same first card and the same free nights — no slug or date is written down
    // here to go stale the next time the seed regenerates.
    const stay = await firstStay(request);
    const window = await findFreeWindow(request, stay.slug, 2);

    await visit(page, '/stays');

    // The card's only anchor is its title, stretched over the surface — so this is both
    // the accessible name a screen reader announces and the thing a mouse hits.
    await page.getByRole('link', { name: stay.name }).first().click();

    await expect(page).toHaveURL(new RegExp(`/stays/${stay.slug}`));
    await expect(page.getByRole('heading', { name: /about this stay/i })).toBeVisible();

    await chooseTrip(page, window, 2);

    /*
     * Exactly one Reserve, not "at least one". Both layouts render the control and only
     * one of them is ever on screen; a count of two would mean the sticky panel and the
     * phone bar were visible together, which is a real regression that `.first()` hides.
     */
    const reserve = reserveLink(page);
    await expect(reserve).toHaveCount(1);
    await expect(reserve).toHaveAttribute('href', new RegExp(`checkIn=${window.start}`));
    await expect(reserve).toHaveAttribute('href', new RegExp(`checkOut=${window.end}`));

    await reserve.click();

    await expect(page.getByRole('heading', { name: /complete your booking/i })).toBeVisible();

    // Filled explicitly even though the demo user pre-seeds the name and email: those
    // defaults are captured once at mount, and a spec that relies on them is asserting
    // about a default rather than about the form.
    await page.getByLabel('Full name').fill('Maya Santos');
    await page.getByLabel('Email address').fill('maya@example.com');
    await page.getByLabel('Card number').fill('4242 4242 4242 4242');
    await page.getByLabel('Expiry').fill('12/30');
    await page.getByLabel('CVC').fill('123');

    await page.getByRole('button', { name: /complete booking/i }).click();

    await expect(page.getByRole('heading', { name: /booking confirmed/i })).toBeVisible();

    const code = (await page.locator('code').first().innerText()).trim();
    expect(code).toMatch(/^CAL-[A-Z0-9]{6}$/);

    // The code is in the URL, which is the only reason the page can survive what happens
    // next: the booking is the SERVER's, fetched by code, not a value handed forward in
    // memory from the form that created it.
    await expect(page).toHaveURL(new RegExp(`/bookings/${code}$`));

    await page.reload({ waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: /booking confirmed/i })).toBeVisible();
    await expect(page.getByText(code)).toBeVisible();
  });
});
