import type { StaysQueryType } from '@calator/schemas/api';
import { StaysQuerySchema } from '@calator/schemas/api';

import type { TripParamType } from '../constants/routes.constants.ts';
import { TRIP_PARAMS } from '../constants/routes.constants.ts';

/**
 * The URL is the search state. This module is the only translator between the two.
 *
 * Applied filters live in the query string so a search is shareable and the back button
 * restores it (AGENTS.md, "Search state"). That makes `URLSearchParams` a boundary like
 * any other, and boundaries are `safeParse`d — a hand-rolled `Number(params.get('page'))`
 * is how `?page=abc` becomes `NaN` and a request for row `NaN`.
 *
 * The same schema the endpoint parses is the schema used here, so the URL cannot express
 * a search the API would reject.
 */

/**
 * Parse a URL's query string with `StaysQuerySchema`, discarding what it rejects.
 *
 * Discarding rather than erroring is deliberate: a URL is user-editable and arrives from
 * bookmarks, shared links and typos. `?guests=-4` should show the default search, not an
 * error screen — the malformed parameter is dropped and the rest of the search survives.
 */
export function parseStaysQuery(params: URLSearchParams): StaysQueryType {
  const result = StaysQuerySchema.safeParse(Object.fromEntries(params));

  if (result.success) return result.data;

  // Retry without the offending fields rather than throwing the whole search away: a bad
  // `maxPrice` should not also lose the city the traveller typed.
  const rejected = new Set(result.error.issues.map((issue) => String(issue.path[0] ?? '')));
  const survivors = Object.fromEntries([...params].filter(([key]) => !rejected.has(key)));

  const retry = StaysQuerySchema.safeParse(survivors);

  // The defaults alone always parse — every remaining field is optional or defaulted —
  // so this is a real fallback and not a disguised throw.
  return retry.success ? retry.data : StaysQuerySchema.parse({});
}

/**
 * A parsed query back into a query string.
 *
 * Undefined and empty values are omitted rather than serialized as `key=`, because
 * `?q=&city=` in the address bar reads as a search that was made and returned nothing.
 * Keys are emitted in a stable order so the same search always produces the same URL —
 * two URLs that differ only in parameter order defeat sharing and browser history.
 */
export function staysQueryToSearchParams(query: Partial<StaysQueryType>): URLSearchParams {
  const params = new URLSearchParams();

  for (const key of Object.keys(query).sort()) {
    const value = query[key as keyof StaysQueryType];

    if (value === undefined || value === null || value === '') continue;

    params.set(key, String(value));
  }

  return params;
}

/**
 * The dates and party size, lifted out of whatever search they were chosen in.
 *
 * Chosen once on `/stays`, they have to survive the hop into details and the hop onward
 * into checkout, or the booking panel greets someone who has already picked their dates
 * with an empty calendar.
 */
export type TripParamsType = Partial<Record<TripParamType, string>>;

/**
 * A trip held as component state, back into the shape the URL helpers speak.
 *
 * The conditional assignment is not decoration: `exactOptionalPropertyTypes` is on, so
 * `{ checkIn: undefined }` and `{}` are different types, and only the second one means
 * "no date". Written once here so that every caller building a trip out of `string |
 * undefined` state does not re-derive the same three lines and get one of them wrong.
 */
export function toTripParams(
  checkIn: string | undefined,
  checkOut: string | undefined,
  guests: number,
): TripParamsType {
  const trip: TripParamsType = { guests: guests.toString() };

  if (checkIn) trip.checkIn = checkIn;
  if (checkOut) trip.checkOut = checkOut;

  return trip;
}

export function readTripParams(params: URLSearchParams): TripParamsType {
  const trip: TripParamsType = {};

  for (const key of TRIP_PARAMS) {
    const value = params.get(key);

    if (value) trip[key] = value;
  }

  return trip;
}

/**
 * Append the trip to a route the `ROUTES` map produced.
 *
 * Every link that crosses a screen boundary goes through this, which is what makes the
 * continuity a property of the app rather than a thing six components each remember.
 */
export function withTripParams(href: string, trip: TripParamsType): string {
  const params = new URLSearchParams();

  for (const key of TRIP_PARAMS) {
    const value = trip[key];

    if (value) params.set(key, value);
  }

  const suffix = params.toString();

  return suffix ? `${href}?${suffix}` : href;
}

/**
 * The trip written back INTO a query string that already exists, rather than replacing it.
 *
 * `withTripParams` builds a fresh URL for a link; this edits the one already in the address
 * bar, which is a different job: a details page can arrive carrying the search it was opened
 * from, and dropping those parameters on the first calendar click would quietly rewrite
 * where the visitor came from. Every non-trip key is left exactly as it was found.
 *
 * A cleared date is DELETED, not written as `checkIn=`. An empty parameter reads as a value
 * that was chosen and happens to be blank, and `readTripParams` would have to know to
 * distinguish the two — the absence is the honest encoding of "not picked".
 */
export function mergeTripParams(search: string, trip: TripParamsType): string {
  const params = new URLSearchParams(search);

  for (const key of TRIP_PARAMS) {
    const value = trip[key];

    if (value) params.set(key, value);
    else params.delete(key);
  }

  return params.toString();
}
