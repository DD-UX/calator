import { z } from 'zod';

import { BookingStatusSchema } from './constants.ts';
import { IsoDateSchema } from './date-range.ts';
import { StaySchema } from './stay.ts';
import { UserSchema } from './user.ts';

/**
 * Human-friendly and speakable over a phone: `CAL-7F3K9Q`. The alphabet deliberately
 * excludes I, O, 0 and 1 — a confirmation code gets read aloud and typed by hand, and
 * "was that an O or a zero?" is a support ticket.
 */
export const CONFIRMATION_CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const ConfirmationCodeSchema = z.string().regex(/^CAL-[2-9A-HJ-NP-Z]{6}$/);
export type ConfirmationCodeType = z.infer<typeof ConfirmationCodeSchema>;

export const BookingSchema = z.object({
  id: z.string(),
  confirmationCode: ConfirmationCodeSchema,
  userId: UserSchema.shape.id,
  stayId: StaySchema.shape.id,
  checkIn: IsoDateSchema,
  checkOut: IsoDateSchema,
  guests: z.number().int().positive(),
  guestName: z.string(),
  guestEmail: z.email(),

  /** Every figure is integer cents, recomputed server-side at booking time. */
  subtotalCents: z.number().int().nonnegative(),
  cleaningFeeCents: z.number().int().nonnegative(),
  taxesCents: z.number().int().nonnegative(),
  totalCents: z.number().int().nonnegative(),

  status: BookingStatusSchema,
  createdAt: z.string(),
});

export type BookingModel = z.infer<typeof BookingSchema>;

/** The confirmation page renders the booking together with the stay it is for. */
export const BookingWithStaySchema = BookingSchema.extend({
  stay: StaySchema,
});

export type BookingWithStayModel = z.infer<typeof BookingWithStaySchema>;

/**
 * The write contract.
 *
 * Note what is absent: `userId` (resolved from the cookie server-side) and every
 * money field. The client displays a total; the server computes the one that is
 * charged. Accepting either from the body would mean a booking's price is whatever
 * the caller says it is.
 */
export const CreateBookingFieldsSchema = z.object({
  stayId: StaySchema.shape.id,
  checkIn: IsoDateSchema,
  checkOut: IsoDateSchema,
  guests: z.number().int().positive().max(20),
  guestName: z.string().trim().min(2, 'Please enter the guest name.'),
  guestEmail: z.email('Please enter a valid email address.'),

  /** Explicitly a mock, shaped so the UI can say so out loud. */
  payment: z.object({ mock: z.literal(true) }),
});

/**
 * The shape is exported separately from the refined schema because zod refuses `.pick()`
 * and `.omit()` on a schema carrying refinements — a cross-field rule cannot survive its
 * fields being removed, so it declines rather than quietly dropping the check.
 *
 * The checkout form needs exactly two of these fields (the traveller types a name and an
 * email; every other field comes from the URL and the loaded stay), and it must validate
 * them with the same rules the endpoint applies or the two drift. `.pick()` off the shape
 * is how it gets them. The refined schema below remains what the SDK and the route parse.
 */
export const CreateBookingInputSchema = CreateBookingFieldsSchema.refine(
  (input) => input.checkIn < input.checkOut,
  {
    message: 'Check-out must be after check-in.',
    path: ['checkOut'],
  },
);

export type CreateBookingInputType = z.infer<typeof CreateBookingInputSchema>;
