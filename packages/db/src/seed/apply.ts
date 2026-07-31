import type { DatabaseType } from '../client.ts';

import { blockedDates, bookings, favorites, guestReviews, reviews, stays, staySummaries, users } from '../schema.ts';
import { buildSeedData, type SeedDataType } from './seed.ts';

/**
 * The half of the seed that touches SQLite. `buildSeedData()` decides *what* the rows
 * are; this decides only *when* they hit the database, which keeps the interesting
 * logic testable without a file on disk.
 */

/**
 * Deleted in reverse dependency order, then re-inserted.
 *
 * `ON DELETE CASCADE` would make most of this redundant, but only while foreign keys
 * are actually on — and they are a per-connection pragma that is off by default, so
 * relying on cascade means the seed silently leaves orphans on any connection that
 * forgot `enableForeignKeys()`. Deleting explicitly costs six statements and does not
 * care.
 */
const CLEAR_ORDER = [bookings, favorites, guestReviews, reviews, staySummaries, blockedDates, stays, users];

/**
 * libSQL caps how many parameters one statement may carry, and 24 stays' worth of
 * reviews comfortably exceeds it. Chunking is not an optimisation here; it is the
 * difference between working and `too many SQL variables`.
 */
const CHUNK_SIZE = 100;

function chunk<T>(rows: readonly T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < rows.length; i += size) chunks.push(rows.slice(i, i + size));
  return chunks;
}

export async function applySeed(db: DatabaseType, data: SeedDataType = buildSeedData()) {
  for (const table of CLEAR_ORDER) {
    await db.delete(table);
  }

  // Insertion order is the mirror image: parents before the rows that reference them.
  await insertAll(db, users, data.users);
  await insertAll(db, stays, data.stays);
  await insertAll(db, blockedDates, data.blockedDates);
  await insertAll(db, reviews, data.reviews);
  await insertAll(db, guestReviews, data.guestReviews);
  await insertAll(db, staySummaries, data.staySummaries);
  await insertAll(db, favorites, data.favorites);
  await insertAll(db, bookings, data.bookings);

  return {
    users: data.users.length,
    stays: data.stays.length,
    blockedDates: data.blockedDates.length,
    reviews: data.reviews.length,
    guestReviews: data.guestReviews.length,
    staySummaries: data.staySummaries.length,
    favorites: data.favorites.length,
    bookings: data.bookings.length,
  };
}

/* eslint-disable @typescript-eslint/no-explicit-any -- see below */
/**
 * Drizzle's insert types are per-table generics, and expressing "any table with rows
 * that match it" in a single signature needs machinery that would be longer than the
 * seven call sites it serves. The looseness is contained to this one function; every
 * caller above is fully typed because `SeedDataType` is built from `$inferInsert`.
 */
async function insertAll(db: DatabaseType, table: any, rows: readonly any[]): Promise<void> {
  if (rows.length === 0) return;
  for (const batch of chunk(rows, CHUNK_SIZE)) {
    await db.insert(table).values(batch);
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */
