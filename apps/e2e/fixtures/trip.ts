import type { APIRequestContext, BrowserContext, Page } from '@playwright/test';
import { expect } from '@playwright/test';

import type { DateRangeType, IsoDateType } from '@calator/schemas/date-range';
import type { StayModel } from '@calator/schemas/stay';
import { AvailabilityResponseSchema, StaysResponseSchema } from '@calator/schemas/api';
import { BookingWithStaySchema } from '@calator/schemas/booking';
import { addDays, isRangeAvailable, todayIso } from '@calator/schemas/date-range';

/**
 * What the specs need from the world before they can assert anything about it.
 *
 * WHY THESE REACH THE APP OVER HTTP AND NOT THROUGH THE SDK. `packages/sdk` is the code
 * under test as much as the pages are. A spec that asked the SDK to parse the response
 * would be asking the suspect to sign its own alibi: an SDK that mis-read a field would
 * hand the same wrong value to both the app and the assertion, and the two would agree
 * with each other while the product was broken. So the specs speak HTTP and parse with
 * `@calator/schemas` — the same contract, verified independently.
 *
 * WHY DATES ARE DISCOVERED AND NOT HARDCODED. The seed blocks two to four ranges per stay
 * across the NEXT NINETY DAYS, so its calendar moves with the day it was run on. A spec
 * with `'2026-08-12'` in it is a spec that passes until someone re-seeds, then fails on a
 * Tuesday for reasons that have nothing to do with the code. These ask the availability
 * endpoint what is free and pick from the answer.
 */

export interface TripWindowType extends DateRangeType {
  nights: number;
}

/**
 * The first window of `nights` consecutive nights that the stay has free.
 *
 * Starts at tomorrow rather than today: check-in is a future act, and the booking form's
 * own validation says so, so a window starting today would be rejected for a reason that
 * has nothing to do with the thing being tested.
 *
 * `isRangeAvailable` is imported rather than reimplemented on purpose — half-open ranges
 * are exactly the arithmetic a hand-rolled second copy gets wrong by one day, and the
 * server is already using this function to decide the same question.
 */
export async function findFreeWindow(
  request: APIRequestContext,
  slug: string,
  nights = 2,
): Promise<TripWindowType> {
  const response = await request.get(`/api/stays/${slug}/availability`);
  expect(response.status()).toBe(200);

  const availability = AvailabilityResponseSchema.parse(await response.json());
  const blocked = availability.blocked.map((range) => ({ start: range.start, end: range.end }));

  // 120 rather than 90: the seed's blocks stop at 90 days out, so a window is guaranteed
  // to exist inside this span even if every one of them lands early and back to back.
  for (let offset = 1; offset <= 120; offset += 1) {
    const start = addDays(todayIso(), offset);
    const end = addDays(start, nights);

    if (isRangeAvailable({ start, end }, blocked)) return { start, end, nights };
  }

  throw new Error(
    `No ${nights}-night window free for ${slug} within 120 days — is the seed stale?`,
  );
}

/**
 * Takes a window off the market by booking it through the API, and hands back the code.
 *
 * The 409 spec needs a collision that is real rather than staged, and the honest way to
 * manufacture one is to let the server create the booking it will later refuse to
 * duplicate. Doing it over HTTP (rather than by writing a row with Drizzle) means the
 * conflict is produced by exactly the code path a second visitor would take.
 *
 * That code path now includes the gate: every mutation requires a session, so this signs
 * in first. It does so through `POST /api/session` rather than by planting the cookie,
 * because the cookie is `httpOnly` and server-written by design — a fixture that forged
 * it would be testing a door the product does not have. The request context keeps its own
 * jar, separate from the browser's, which is what makes this a genuinely OTHER visitor.
 */
export async function bookWindow(
  request: APIRequestContext,
  stayId: string,
  window: DateRangeType,
): Promise<string> {
  const entered = await request.post('/api/session');
  expect(entered.status()).toBe(201);

  const response = await request.post('/api/bookings', {
    data: {
      stayId,
      checkIn: window.start,
      checkOut: window.end,
      guests: 2,
      guestName: 'Maya Santos',
      guestEmail: 'maya@example.com',
      payment: { mock: true },
    },
  });

  expect(response.status()).toBe(201);

  return BookingWithStaySchema.parse(await response.json()).confirmationCode;
}

/**
 * Puts the visitor past the welcome gate without walking through it.
 *
 * The gate has a spec of its own (`session.spec.ts`), which clicks the real button and
 * watches the real cookie appear. Every OTHER spec is about something behind the gate,
 * and re-walking a covered path five times buys nothing but wall-clock — so those seed
 * the cookie the API would have set. The value is the demo user's id, which is the one
 * `getCurrentUser()` falls back to anyway.
 */
export async function seedSession(context: BrowserContext, baseURL: string) {
  await context.addCookies([{ name: 'calator_user', value: 'usr_maya', url: baseURL }]);
}

/** The theme cookie the root layout reads server-side, so the first paint is correct. */
export async function seedTheme(context: BrowserContext, baseURL: string, theme: string) {
  await context.addCookies([{ name: 'calator_theme', value: theme, url: baseURL }]);
}

/** A stay id from its slug — the booking endpoint speaks ids, the URLs speak slugs. */
export async function stayIdFor(request: APIRequestContext, slug: string): Promise<string> {
  const response = await request.get(`/api/stays/${slug}`);
  expect(response.status()).toBe(200);

  const body = (await response.json()) as { id: string };

  return body.id;
}

/** `YYYY-MM-DD` for a day offset from today — the URL's date format. */
export function dayFromToday(offset: number): IsoDateType {
  return addDays(todayIso(), offset);
}

/**
 * The stay a spec should work on, taken from the same query the search page runs.
 *
 * Naming a slug in a spec would tie it to one row of a seed that regenerates, and reading
 * `items[0]` of the default query means the spec and the page are looking at the same
 * first card — so "click the stay I looked up" and "click the first card" are the same
 * act, and no spec has to search for a stay it already knows the name of.
 */
export async function firstStay(request: APIRequestContext): Promise<StayModel> {
  const response = await request.get('/api/stays');
  expect(response.status()).toBe(200);

  const [stay] = StaysResponseSchema.parse(await response.json()).items;

  if (!stay) throw new Error('The seed produced no stays — run `pnpm db:seed`.');

  return stay;
}

/**
 * `page.goto` with the one wait option that terminates on this app.
 *
 * NEVER `networkidle` here, and it is not a style preference: every card and gallery pulls
 * a remote placeholder image, so the network never goes quiet for the 500ms that condition
 * wants and the call times out on a page that has been usable for seconds. `load` has the
 * same shape of problem more slowly. The app is client-rendered anyway — the useful wait
 * is always for the element the fetch produced, which is what every spec does next.
 */
export async function visit(page: Page, path: string): Promise<void> {
  await page.goto(path, { waitUntil: 'domcontentloaded' });
}
