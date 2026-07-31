import { expect, test } from '@playwright/test';

import { dayCell, openTripFields } from '../fixtures/booking-ui.ts';
import { bookWindow, findFreeWindow, firstStay, seedSession, visit } from '../fixtures/trip.ts';

/**
 * THE RACE THE SERVER IS SUPPOSED TO WIN.
 *
 * Two visitors want the same nights. One of them gets there first, and the second must be
 * told plainly — not shown a spinner, not handed a duplicate booking, and not left with a
 * dead end. This is the spec that proves the client total is DISPLAY ONLY: the checkout
 * page has a perfectly good price on screen and the server still refuses the trip.
 *
 * THE COLLISION IS REAL, NOT STAGED. The first booking is made over HTTP through the same
 * `POST /api/bookings` a second browser would use, rather than by writing a row with
 * Drizzle. A hand-written row would prove the 409 branch of the handler; this proves the
 * handler disagrees with ITSELF one call later, which is the actual failure mode.
 *
 * The checkout URL is entered directly here, which is the honest reproduction: the losing
 * visitor picked those dates while they were still free, so their tab is holding a link
 * that was valid when it was made. Walking the calendar first would be impossible — by
 * then the days are already blocked out, which is the OTHER half of this spec.
 */

test.describe('nights that were taken a moment ago', () => {
  test('refuses the booking, says why, and sends the visitor back to a calendar that agrees', async ({
    page,
    context,
    request,
    baseURL,
  }) => {
    await seedSession(context, baseURL ?? '');

    const stay = await firstStay(request);
    const window = await findFreeWindow(request, stay.slug, 2);

    // Someone else gets there first.
    await bookWindow(request, stay.id, window);

    const checkout = `/stays/${stay.slug}/checkout?checkIn=${window.start}&checkOut=${window.end}&guests=2`;
    await visit(page, checkout);

    await expect(page.getByRole('heading', { name: /complete your booking/i })).toBeVisible();

    await page.getByLabel('Full name').fill('Ana Petrescu');
    await page.getByLabel('Email address').fill('ana@example.com');
    await page.getByLabel('Card number').fill('4242 4242 4242 4242');
    await page.getByLabel('Expiry').fill('12/30');
    await page.getByLabel('CVC').fill('123');

    await page.getByRole('button', { name: /complete booking/i }).click();

    await expect(page.getByText(/dates no longer available/i)).toBeVisible();
    await expect(page.getByText(/just taken/i)).toBeVisible();

    // Never left on a page whose only action fails: the error carries the way out.
    const back = page.getByRole('link', { name: /back to the calendar/i });
    await expect(back).toBeVisible();
    await back.click();

    await expect(page).toHaveURL(new RegExp(`/stays/${stay.slug}`));

    // And the calendar has caught up — the nights the server just refused are not
    // offered again. Availability is read fresh from the API, so this is the second
    // endpoint agreeing with the first rather than a cached client guess.
    const scope = await openTripFields(page);
    const taken = await dayCell(scope, window.start);

    await expect(taken, `${window.start} was just booked and must not be offered`).toBeDisabled();
  });
});
