import type { BookingModel } from '@calator/schemas/booking';
import type { StayModel } from '@calator/schemas/stay';

/**
 * Every URL in the app, in one place.
 *
 * This map is what lets the features be built independently: a stay card links to a
 * details page whose file does not exist yet, and checkout links to a confirmation page
 * written by someone else, without either author reading the other's code. A hand-written
 * `` `/stays/${slug}` `` in six components is six chances to disagree about the shape.
 *
 * Functions rather than templates because the dynamic segments need encoding, and because
 * the parameter types are taken by indexed access off the models — a route that takes a
 * slug says so in its signature.
 */
export const ROUTES = {
  welcome: '/',
  stays: '/stays',
  favorites: '/favorites',
  reviews: '/reviews',
  stay: (slug: StayModel['slug']) => `/stays/${encodeURIComponent(slug)}`,
  checkout: (slug: StayModel['slug']) => `/stays/${encodeURIComponent(slug)}/checkout`,
  confirmation: (code: BookingModel['confirmationCode']) => `/bookings/${encodeURIComponent(code)}`,
} as const;

/**
 * The search parameters that travel WITH the traveller, from the search page into details
 * and onward into checkout.
 *
 * Dates and party size are chosen once on `/stays` and must survive two navigations, or
 * the booking panel greets someone who has already picked their dates with an empty
 * calendar. They are carried in the query string rather than in a context because a
 * details page URL has to be shareable and back-button-safe — the same reason the applied
 * search state lives in the URL.
 *
 * These names deliberately match `StaysQuerySchema`'s field names, so the same parser
 * reads them on every screen.
 */
export const TRIP_PARAMS = ['checkIn', 'checkOut', 'guests'] as const;

export type TripParamType = (typeof TRIP_PARAMS)[number];
