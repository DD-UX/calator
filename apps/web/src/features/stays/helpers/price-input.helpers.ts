import { centsToEuros, eurosToCents } from '@calator/schemas/money';

/**
 * The euro↔cent boundary for the price filter's two `<input type="number">` controls.
 *
 * The API speaks cents — `minPrice`/`maxPrice` are compared against
 * `stays.nightly_price_cents` — and AGENTS.md makes that the law for every wire: "money is
 * integer cents everywhere; format only at the render edge". A text input labelled `(€)`
 * IS a render edge, in both directions, so this is where the conversion belongs.
 *
 * Everything here is string-in/number-out on purpose. A controlled numeric input holds a
 * STRING, and it holds `''` while empty — which `Number('')` helpfully turns into `0`, a
 * perfectly valid `nonnegative()` price that would pin `minPrice=0` into the URL the first
 * time someone cleared the box. Absence has to survive as `undefined` all the way through.
 */

/**
 * Cents from the URL → what the traveller should see in a euro-labelled box.
 *
 * `undefined` and empty string are the same thing to an input, and both mean "no bound".
 */
export function toEuroInput(cents: number | undefined): string {
  return cents === undefined ? '' : centsToEuros(cents).toString();
}

/**
 * What the traveller typed → cents for the wire, or `undefined` for "no bound".
 *
 * Rejects anything non-finite rather than passing `NaN` on: `type="number"` already keeps
 * letters out in a browser, but this helper is also the thing a test or a paste can hand
 * garbage to, and `NaN` would serialize into the URL as the literal string `NaN` and come
 * back as a 400 from a schema that quite reasonably will not coerce it.
 */
export function fromEuroInput(value: string): number | undefined {
  if (value.trim() === '') return undefined;

  const euros = Number(value);

  return Number.isFinite(euros) ? eurosToCents(euros) : undefined;
}
