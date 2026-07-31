import {
  BOOKING_STATUS,
  RATING_MAX,
  RATING_MIN,
  REVIEW_STATUS,
  STAY_TYPE,
} from '@calator/schemas/constants';
import { sql } from 'drizzle-orm';
import { check, index, primaryKey, real, sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

/**
 * The tables. Conventions, applied without exception:
 *
 *  - **Money is `integer` cents.** SQLite's REAL is a float, and a float is how a
 *    total ends up a cent short in a way nobody can reproduce.
 *  - **Dates are `text` ISO `YYYY-MM-DD`.** They sort and compare lexicographically,
 *    which is exactly what the half-open range logic needs, and they carry no
 *    timezone to be misinterpreted.
 *  - **Enums are CHECK constraints generated from the `@calator/schemas` value maps.**
 *    SQLite has no enum type, so without a CHECK the column is a free-text field with
 *    a hopeful name. Generating the list from the shared map means adding a stay type
 *    cannot leave the database behind — there is nowhere to forget it.
 */

/** `check()` wants raw SQL; this keeps the quoting in one place. */
function oneOf(column: string, values: readonly string[]) {
  return sql.raw(`${column} IN (${values.map((value) => `'${value}'`).join(', ')})`);
}

/* -------------------------------------------------------------------------- */

export const stays = sqliteTable(
  'stays',
  {
    id: text('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    type: text('type').$type<keyof typeof STAY_TYPE>().notNull(),
    city: text('city').notNull(),
    country: text('country').notNull(),
    lat: real('lat').notNull(),
    lng: real('lng').notNull(),
    description: text('description').notNull(),

    amenities: text('amenities', { mode: 'json' }).$type<string[]>().notNull(),
    images: text('images', { mode: 'json' }).$type<string[]>().notNull(),

    nightlyPriceCents: integer('nightly_price_cents').notNull(),
    currency: text('currency').notNull(),
    cleaningFeeCents: integer('cleaning_fee_cents').notNull(),
    maxGuests: integer('max_guests').notNull(),

    /**
     * Denormalized, and `real` because an average is not an integer. Individual
     * ratings are integers 1–5 (see `reviews`); these two are different quantities
     * and neither should ever be "corrected" to match the other.
     */
    avgRating: real('avg_rating').notNull().default(0),
    reviewCount: integer('review_count').notNull().default(0),

    createdAt: text('created_at').notNull(),
  },
  (table) => [
    check('stays_type_valid', oneOf('type', Object.values(STAY_TYPE))),
    check('stays_price_nonnegative', sql`nightly_price_cents >= 0 AND cleaning_fee_cents >= 0`),
    check('stays_avg_rating_range', sql`avg_rating >= 0 AND avg_rating <= 5`),
    index('stays_city_idx').on(table.city),
    index('stays_type_idx').on(table.type),
    index('stays_price_idx').on(table.nightlyPriceCents),
  ],
);

/* -------------------------------------------------------------------------- */

/**
 * Availability is the ABSENCE of an overlapping row here — see
 * `isRangeAvailable` in `@calator/schemas/date-range`. Ranges are half-open
 * `[startDate, endDate)`, so a range ending on the 5th and one starting on the 5th
 * do not conflict.
 */
export const blockedDates = sqliteTable(
  'blocked_dates',
  {
    id: text('id').primaryKey(),
    stayId: text('stay_id')
      .notNull()
      .references(() => stays.id, { onDelete: 'cascade' }),
    startDate: text('start_date').notNull(),
    endDate: text('end_date').notNull(),
  },
  (table) => [
    check('blocked_dates_ordered', sql`start_date < end_date`),
    index('blocked_dates_stay_idx').on(table.stayId),
  ],
);

/* -------------------------------------------------------------------------- */

/** No passwords, no roles — by design. See `@calator/schemas/user`. */
export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  avatarUrl: text('avatar_url').notNull(),
  createdAt: text('created_at').notNull(),
});

/* -------------------------------------------------------------------------- */

export const reviews = sqliteTable(
  'reviews',
  {
    id: text('id').primaryKey(),
    stayId: text('stay_id')
      .notNull()
      .references(() => stays.id, { onDelete: 'cascade' }),
    authorId: text('author_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),

    /**
     * Integer 1–5, constrained here AND in the Zod schema. The star control can only
     * produce whole stars, so the column must only be able to hold them — a rule
     * enforced in one layer is a rule a migration or a script will walk around.
     */
    rating: integer('rating').notNull(),
    body: text('body').notNull(),
    status: text('status').$type<keyof typeof REVIEW_STATUS>().notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    check('reviews_rating_whole_stars', sql.raw(`rating BETWEEN ${RATING_MIN} AND ${RATING_MAX}`)),
    check('reviews_status_valid', oneOf('status', Object.values(REVIEW_STATUS))),
    index('reviews_stay_idx').on(table.stayId),
    index('reviews_status_idx').on(table.status),
  ],
);

/* -------------------------------------------------------------------------- */

/**
 * Composite primary key: favouriting is set membership, not an event. The database
 * says the same pair cannot exist twice, which is what makes `PUT` idempotent and a
 * retry harmless.
 */
export const favorites = sqliteTable(
  'favorites',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    stayId: text('stay_id')
      .notNull()
      .references(() => stays.id, { onDelete: 'cascade' }),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.stayId] }),
    index('favorites_user_idx').on(table.userId),
  ],
);

/* -------------------------------------------------------------------------- */

export const bookings = sqliteTable(
  'bookings',
  {
    id: text('id').primaryKey(),
    confirmationCode: text('confirmation_code').notNull().unique(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    stayId: text('stay_id')
      .notNull()
      .references(() => stays.id, { onDelete: 'cascade' }),

    checkIn: text('check_in').notNull(),
    checkOut: text('check_out').notNull(),
    guests: integer('guests').notNull(),

    /** Prefilled from the current user but editable — you can book for someone else. */
    guestName: text('guest_name').notNull(),
    guestEmail: text('guest_email').notNull(),

    /** Every figure recomputed server-side at booking time. Client totals are display-only. */
    subtotalCents: integer('subtotal_cents').notNull(),
    cleaningFeeCents: integer('cleaning_fee_cents').notNull(),
    taxesCents: integer('taxes_cents').notNull(),
    totalCents: integer('total_cents').notNull(),

    status: text('status').$type<keyof typeof BOOKING_STATUS>().notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    check('bookings_dates_ordered', sql`check_in < check_out`),
    check('bookings_guests_positive', sql`guests > 0`),
    check('bookings_status_valid', oneOf('status', Object.values(BOOKING_STATUS))),
    check('bookings_total_adds_up', sql`total_cents = subtotal_cents + cleaning_fee_cents + taxes_cents`),
    index('bookings_user_idx').on(table.userId),
    index('bookings_stay_idx').on(table.stayId),
  ],
);

/* -------------------------------------------------------------------------- */

/**
 * Guest reviews — a host's (the stay's) voice about a guest. Read-only in the UI,
 * seeded to give the "About you" tab substance. Same rating rules as `reviews`:
 * integer 1–5, CHECK-constrained at both layers.
 */
export const guestReviews = sqliteTable(
  'guest_reviews',
  {
    id: text('id').primaryKey(),
    stayId: text('stay_id')
      .notNull()
      .references(() => stays.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),

    /** Integer 1–5, constrained at both layers — same law as `reviews`. */
    rating: integer('rating').notNull(),
    body: text('body').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    check('guest_reviews_rating_whole_stars', sql.raw(`rating BETWEEN ${RATING_MIN} AND ${RATING_MAX}`)),
    index('guest_reviews_stay_idx').on(table.stayId),
    index('guest_reviews_user_idx').on(table.userId),
  ],
);

/* -------------------------------------------------------------------------- */

/**
 * Authored at seed time to read like an LLM summary distilled from that stay's
 * reviews. One row per stay, so the stay id is the key.
 */
export const staySummaries = sqliteTable('stay_summaries', {
  stayId: text('stay_id')
    .primaryKey()
    .references(() => stays.id, { onDelete: 'cascade' }),
  summary: text('summary').notNull(),
  highlights: text('highlights', { mode: 'json' }).$type<string[]>().notNull(),
  vibeTags: text('vibe_tags', { mode: 'json' }).$type<string[]>().notNull(),
});
