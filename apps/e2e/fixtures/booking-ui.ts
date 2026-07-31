import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';

import type { IsoDateType } from '@calator/schemas/date-range';

import type { TripWindowType } from './trip.ts';

/**
 * Driving the booking controls, which are not in the same place on every screen.
 *
 * THE DETAILS PAGE HAS TWO LAYOUTS AND THIS IS THE WHOLE REASON THE SUITE HAS TWO
 * PROJECTS. Above `lg` the calendar and the guests field sit in a sticky side panel that
 * is simply on screen. Below it the same fields live in a bottom sheet that a bar has to
 * open first. A spec written against only one of those shapes cannot see the bug that was
 * actually shipped here — the fields were desktop-only, so on a phone there was nowhere in
 * the entire product to choose dates and the golden path was unreachable. These helpers
 * branch on the viewport and drive whichever shape is live, so one spec proves both.
 *
 * THE BREAKPOINT IS READ FROM THE VIEWPORT, NOT FROM A PROJECT NAME. The layout switch is
 * a CSS media query; asking the viewport is asking the same question the browser asked.
 * Keying off `test.info().project.name` would let a project renamed or resized in the
 * config quietly start testing the wrong layout while still passing.
 */

/** Tailwind's `lg` — the width at which the panel appears and the bottom bar leaves. */
const LG_BREAKPOINT = 1024;

export function isNarrow(page: Page): boolean {
  return (page.viewportSize()?.width ?? LG_BREAKPOINT) < LG_BREAKPOINT;
}

/**
 * Gets the trip fields on screen and hands back the region they are in.
 *
 * The returned locator matters: on a phone Radix marks the rest of the document
 * `aria-hidden` while the sheet is open, and the desktop panel is still in the DOM behind
 * it. Scoping to the dialog means a query cannot accidentally answer with the hidden
 * twin's controls — which is exactly how a broken mobile layout once passed a unit test.
 */
export async function openTripFields(page: Page): Promise<Locator> {
  if (!isNarrow(page)) {
    await expect(page.getByRole('grid')).toBeVisible();

    return page.locator('body');
  }

  // The bar leads with whichever action is actually available: "Choose dates" when there
  // is no trip yet, "Dates" once there is one and Reserve has taken the primary slot.
  await page.getByRole('button', { name: /^(choose dates|dates)$/i }).click();

  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('grid')).toBeVisible();

  return sheet;
}

/** Closes the sheet on a phone; a no-op where the fields never left the page. */
export async function closeTripFields(page: Page): Promise<void> {
  if (!isNarrow(page)) return;

  await page.getByRole('button', { name: /^done$/i }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

/**
 * Brings a specific day into view and hands back its button.
 *
 * Addressed by react-day-picker's `data-day` (the ISO date it stores on the cell) rather
 * than by the day number, because the visible label repeats every month and the trailing
 * days of the neighbouring one are on screen too. `:visible` is doing real work: the
 * layout that is not in use is `display:none`, not unmounted, so a bare CSS query matches
 * cells nobody can click.
 *
 * Returns rather than clicks, because half the specs want the opposite assertion — a day
 * that CANNOT be taken because someone else took it first.
 */
export async function dayCell(scope: Locator, iso: IsoDateType): Promise<Locator> {
  const cell = scope.locator(`td[data-day="${iso}"] button:visible`).first();

  // Five hops covers any window `findFreeWindow` can return (it searches 120 days) with
  // room to spare, and fails loudly rather than looping if the calendar stops advancing.
  for (let hop = 0; hop < 5 && (await cell.count()) === 0; hop += 1) {
    await scope.getByRole('button', { name: /next month/i }).click();
  }

  await expect(cell, `${iso} should be somewhere on the calendar`).toHaveCount(1);

  return cell;
}

/** Taps a day, and says so if the calendar would not let a visitor tap it. */
export async function pickDay(scope: Locator, iso: IsoDateType): Promise<void> {
  const cell = await dayCell(scope, iso);

  await expect(cell, `${iso} should be bookable`).toBeEnabled();
  await cell.click();
}

/** The whole trip in one go: arrival, departure, party size — in whichever layout is up. */
export async function chooseTrip(page: Page, window: TripWindowType, guests = 2): Promise<void> {
  const scope = await openTripFields(page);

  await pickDay(scope, window.start);
  await pickDay(scope, window.end);
  await scope.getByRole('spinbutton', { name: /guests/i }).fill(String(guests));

  /*
   * The night count is the panel's own acknowledgement that it read both taps. Waiting on
   * it here means a later assertion about the price cannot race the range being applied.
   *
   * Matched EXACTLY, because the panel says "2 nights" twice — once as the standalone
   * summary line and once inside "€145 × 2 nights" — and a substring match resolved to
   * both, which is a strict-mode failure rather than a helpful assertion.
   */
  const nights = `${window.nights} ${window.nights === 1 ? 'night' : 'nights'}`;

  await expect(scope.getByText(nights, { exact: true })).toBeVisible();

  await closeTripFields(page);
}

/**
 * The one Reserve a visitor can actually reach.
 *
 * Asserted to be unique rather than `.first()`-ed. Both layouts render a Reserve and only
 * one of them is ever visible, so a count of two would mean the bottom bar and the side
 * panel were on screen together — a real regression that `.first()` would hide.
 */
export function reserveLink(page: Page): Locator {
  return page.getByRole('link', { name: /^reserve$/i });
}
