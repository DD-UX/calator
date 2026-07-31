import type { Locator } from '@playwright/test';
import { expect, test } from '@playwright/test';

import { firstStay, seedSession, visit } from '../fixtures/trip.ts';

/**
 * MODERATION, PROVEN FROM THE OUTSIDE.
 *
 * The rule is that a review carrying blocklisted language is HELD, and a held review is
 * not published — so the assertion that matters is not the toast, it is that the words
 * never reach the page. Both are checked, and the second is checked AFTER A RELOAD, which
 * is the only version of the question the server can answer: a client that merely refuses
 * to render what it just posted would pass a same-render assertion and still be leaking
 * the row to every other visitor.
 *
 * THE CLEAN REVIEW IS HALF THE SPEC, and the more important half. A moderation filter
 * that holds everything is trivially "safe" and completely broken; the guardrail only
 * means something next to proof that ordinary praise still goes straight up.
 *
 * The rating is a real radio in a real radiogroup — five integers, no halves — because
 * that is the domain rule (individual ratings are integers 1–5; only the stay's average
 * is decimal). Clicking it here is the same act a visitor performs.
 */

/** Distinct per project and per run: both browsers post to the same seeded stay. */
function marker(): string {
  return `${test.info().project.name}-${Date.now().toString(36)}`;
}

/**
 * Picks a star the way a visitor does — by clicking the star.
 *
 * The radio itself is `sr-only` and sits under the `<svg>` that shows it, so `.check()`
 * fails Playwright's hit-target test ("subtree intercepts pointer events"). That is the
 * control being built RIGHT: the input carries the semantics for assistive tech, the
 * label carries the pixels, and a mouse lands on the label. So the click goes where the
 * pointer would, and the assertion is made against the input that actually holds state.
 */
async function pickStars(form: Locator, rating: number): Promise<void> {
  const name = `${rating} ${rating === 1 ? 'star' : 'stars'}`;

  await form.locator(`label:has(input[aria-label="${name}"])`).click();
  await expect(form.getByRole('radio', { name })).toBeChecked();
}

test.describe('leaving a review', () => {
  test('holds the spam and publishes the praise', async ({ page, context, request, baseURL }) => {
    await seedSession(context, baseURL ?? '');

    const stay = await firstStay(request);
    const details = `/stays/${stay.slug}`;

    await visit(page, details);
    await expect(page.getByRole('heading', { name: /^reviews$/i })).toBeVisible();

    // Scoped to the form, because a stay with no reviews yet also renders a `role=status`
    // empty state — the outcome message must be found by what it IS, not by being alone.
    const form = page
      .locator('form')
      .filter({ has: page.getByRole('button', { name: /submit review/i }) });

    // ---- The one that should not make it through ----------------------------------
    const spam = `Total scam, this host is a fraud, do not book here ${marker()}`;

    await pickStars(form, 5);
    await form.getByLabel('Your review').fill(spam);
    await form.getByRole('button', { name: /submit review/i }).click();

    // `role="status"` and not a bare text match: the outcome is announced to assistive
    // tech or it did not happen for everyone.
    await expect(form.getByRole('status')).toContainText(/being reviewed/i);

    // The real assertion. Re-fetched from the server, so this is about what was STORED
    // and served, not about what this particular render chose to paint.
    await visit(page, details);
    await expect(page.getByText(spam)).toHaveCount(0);

    // ---- The one that should ------------------------------------------------------
    const praise = `Wonderful light in the mornings and a quiet street at night ${marker()}`;

    await pickStars(form, 5);
    await form.getByLabel('Your review').fill(praise);
    await form.getByRole('button', { name: /submit review/i }).click();

    await expect(form.getByRole('status')).toContainText(/published/i);
    await expect(page.getByText(praise)).toBeVisible();
  });
});
