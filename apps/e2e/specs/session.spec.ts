import { expect, test } from '@playwright/test';

import { visit } from '../fixtures/trip.ts';

/**
 * THE GATE, WALKED THE LONG WAY ROUND — the one spec that does NOT seed the cookie.
 *
 * Every other spec starts already inside, because re-proving the front door five times
 * buys nothing but wall-clock. This is where the door itself is checked, and it is
 * checked in both directions: locked from outside, and locked from inside too. A gate
 * that lets you in but keeps showing you the welcome screen afterwards is only half
 * built, and that half is the one people notice.
 *
 * THE REDIRECTS ARE THE SERVER'S. `/` sends you to `/stays` when the cookie is present,
 * and `(app)/layout.tsx` sends you back to `/` when it is not — both before any HTML is
 * produced. A client-side guard would render the wrong screen first and correct it
 * afterwards, which is exactly the flash the cookie exists to avoid, and it would leave
 * the protected page briefly readable.
 *
 * THE COOKIE IS `httpOnly`, WHICH IS ASSERTED. It is written by `POST /api/session` and
 * never by `document.cookie`, and that is the point: identity is attached server-side, so
 * no request body ever carries a `userId` for the server to trust.
 */

test.describe('the welcome gate', () => {
  test('keeps the app closed, opens it once, and closes it again on the way out', async ({
    page,
    context,
  }) => {
    // Locked from outside: a direct hit on a page behind the gate never renders it.
    await visit(page, '/stays');
    await expect(page).toHaveURL(/\/$/);

    await expect(page.getByRole('heading', { level: 1, name: 'Călător' })).toBeVisible();
    await expect(page.getByText(/no sign-in required/i)).toBeVisible();

    const enter = page.getByRole('button', { name: /continue as maya santos/i });
    await expect(enter).toBeEnabled();
    await enter.click();

    await expect(page).toHaveURL(/\/stays$/);
    await expect(page.getByRole('heading', { name: /search stays/i })).toBeVisible();

    const session = (await context.cookies()).find((c) => c.name === 'calator_user');
    expect(session?.value).toBe('usr_maya');
    expect(session?.httpOnly, 'the session cookie must not be readable from JS').toBe(true);

    // Locked from inside: the gate is not somewhere you can end up again by accident.
    await visit(page, '/');
    await expect(page).toHaveURL(/\/stays$/);

    // The account surface is a MENU — and its rows are asserted inside it, because Radix
    // leaves the rest of the document in the DOM behind it.
    const trigger = page.getByRole('button', { name: 'Account menu for Maya Santos' });
    await trigger.click();

    const account = page.getByRole('menu');
    await expect(account.getByText(/demo account/i)).toBeVisible();
    await expect(account.getByRole('menuitem', { name: 'My Reviews' })).toHaveAttribute(
      'href',
      '/reviews',
    );
    await account.getByRole('menuitem', { name: /log out/i }).click();

    await expect(page).toHaveURL(/\/$/);

    // Leaving actually leaves — the cookie is gone, not merely ignored by the UI.
    expect((await context.cookies()).find((c) => c.name === 'calator_user')).toBeUndefined();

    // AND THE DOOR STILL OPENS. A gate whose redirect keys off a cookie the client only
    // *thinks* it cleared sends you straight back to `/stays` on this second click, or
    // bounces between the two forever. One round trip proves the loop does not exist.
    await page.getByRole('button', { name: /continue as maya santos/i }).click();
    await expect(page).toHaveURL(/\/stays$/);
    await expect(page.getByRole('button', { name: 'Account menu for Maya Santos' })).toBeVisible();
  });
});
