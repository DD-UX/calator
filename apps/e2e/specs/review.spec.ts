import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

import { claimReviewableStay } from '../fixtures/reviews.ts';
import { firstStay, seedSession, visit } from '../fixtures/trip.ts';

/**
 * REVIEWS ARE EARNED, WRITTEN IN ONE PLACE, AND MODERATED — proven from the outside.
 *
 * The stay's page used to carry a review form for anyone who scrolled far enough. It no
 * longer does, and the first test here is as much about the absence as about the flow:
 * details is a read-only account of what other guests said, plus a pointer to the one
 * screen where a finished trip can be written up. A form that came back would be a
 * regression no unit test in `stay-details` can see on its own, because the thing that
 * changed is which SCREEN owns the act.
 *
 * THE CLEAN REVIEW IS HALF THE SPEC, and the more important half. A moderation filter
 * that holds everything is trivially "safe" and completely broken; the guardrail only
 * means something next to proof that ordinary praise still goes straight up.
 *
 * And the held case is checked AFTER A RELOAD, which is the only version of the question
 * the server can answer: a client that merely refuses to render what it just posted would
 * pass a same-render assertion and still be serving the row to every other visitor.
 *
 * The rating is a real radio in a real radiogroup — five integers, no halves — because
 * that is the domain rule (individual ratings are integers 1–5; only the stay's average
 * is decimal). Clicking it here is the same act a visitor performs.
 */

/** Distinct per project and per run, so no assertion can match another test's words. */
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
async function pickStars(dialog: Locator, rating: number): Promise<void> {
  const name = `${rating} ${rating === 1 ? 'star' : 'stars'}`;

  await dialog.locator(`label:has(input[aria-label="${name}"])`).click();
  await expect(dialog.getByRole('radio', { name })).toBeChecked();
}

/**
 * Opens the write dialog for one named stay and leaves a review in it.
 *
 * The trigger is found by the stay's name rather than by "the first Write review button":
 * "To review" is a list, both browser projects have their own trips in it, and picking by
 * position would make each test's outcome depend on which other tests had already run.
 */
async function writeReview(page: Page, stayName: string, body: string): Promise<void> {
  await page.getByRole('button', { name: `Write review for ${stayName}` }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText(`Review ${stayName}`)).toBeVisible();

  await pickStars(dialog, 5);
  await dialog.getByLabel('Your review').fill(body);
  await dialog.getByRole('button', { name: 'Submit review' }).click();

  // The dialog closes only after the feeds behind it have settled, so its disappearance
  // is the signal that "Written" is safe to read.
  await expect(dialog).toBeHidden();
}

/**
 * One written review, found by the one line of text only it contains.
 *
 * The body paragraph's parent is the review's own column — stay line, held chip, stars
 * and text. Reached by DOM position rather than by class, because the classes are
 * Tailwind and belong to the design; "a review owns its paragraph" is the shape the
 * component actually promises.
 */
function writtenReview(page: Page, body: string): Locator {
  return page.getByText(body).locator('xpath=..');
}

test.describe('leaving a review', () => {
  test('sends you from the stay to My Reviews, and publishes what you write there', async ({
    page,
    context,
    baseURL,
  }) => {
    await seedSession(context, baseURL ?? '');

    const stay = await claimReviewableStay('published');
    const praise = `Wonderful light in the mornings and a quiet street at night ${marker()}`;

    // ---- Details is read-only, even for someone who has earned a review -------------
    await visit(page, `/stays/${stay.slug}`);
    await expect(page.getByRole('heading', { name: /^reviews$/i })).toBeVisible();

    // The eligible case is the only one where a form could plausibly be justified, which
    // is exactly why it is the one asserted against. Both halves of the control are
    // checked — the submit and the field — so a half-deleted form cannot slip through.
    await expect(
      page.locator('form').filter({ has: page.getByRole('button', { name: 'Submit review' }) }),
    ).toHaveCount(0);
    await expect(page.getByLabel('Your review')).toHaveCount(0);

    // What replaced it: a sentence that says where the act moved to.
    await expect(page.getByText('You stayed here — write your review from')).toBeVisible();

    // ---- The route the header offers ------------------------------------------------
    await page.getByRole('button', { name: /^account menu for/i }).click();
    await page.getByRole('menuitem', { name: 'My Reviews' }).click();

    await expect(page.getByRole('heading', { name: 'My reviews' })).toBeVisible();

    await writeReview(page, stay.name, praise);

    // ---- It left the queue and joined the record ------------------------------------
    // A held review spends the author's one review of a stay just as a published one
    // does, so leaving "To review" is not evidence of publication by itself — it is
    // evidence the tab is honest about what is still owed.
    await expect(page.getByRole('button', { name: `Write review for ${stay.name}` })).toHaveCount(
      0,
    );

    await page.getByRole('tab', { name: 'Written' }).click();
    await expect(writtenReview(page, praise)).toBeVisible();
    await expect(writtenReview(page, praise).getByText('Held for review')).toHaveCount(0);

    // ---- And it is public --------------------------------------------------------
    // Re-fetched from the server, so this is about what was STORED and served, not about
    // what one client render chose to paint.
    await visit(page, `/stays/${stay.slug}`);
    await expect(page.getByText(praise)).toBeVisible();
  });

  test('holds the spam, says so, and keeps the words off the stay page', async ({
    page,
    context,
    baseURL,
  }) => {
    await seedSession(context, baseURL ?? '');

    const stay = await claimReviewableStay('held');
    const spam = `Total scam, this host is a fraud, do not book here ${marker()}`;

    await visit(page, '/reviews');
    await expect(page.getByRole('heading', { name: 'My reviews' })).toBeVisible();

    await writeReview(page, stay.name, spam);

    // The author still sees their own words — held is not deleted, and hiding it from the
    // person who wrote it would read as the review having failed to send.
    await page.getByRole('tab', { name: 'Written' }).click();
    await expect(writtenReview(page, spam).getByText('Held for review')).toBeVisible();

    // The assertion that matters. Nobody else gets to read it.
    await visit(page, `/stays/${stay.slug}`);
    await expect(page.getByRole('heading', { name: /^reviews$/i })).toBeVisible();
    await expect(page.getByText(spam)).toHaveCount(0);
  });
});

test.describe('writing a review without a session', () => {
  test('is refused by the server, not merely hidden by the client', async ({ request }) => {
    // Playwright's `request` fixture keeps its own cookie jar, so this call carries no
    // `calator_user` no matter what the browser context in another test did.
    //
    // API-level on purpose: the UI never offers this, which is precisely why the check
    // has to be made where an unauthenticated client would actually arrive. A mutation
    // guarded only by a component that declines to render is not guarded.
    const stay = await firstStay(request);

    const response = await request.post(`/api/stays/${stay.slug}/reviews`, {
      data: { rating: 5, body: 'A review from nobody in particular.' },
    });

    expect(response.status()).toBe(401);
  });
});
