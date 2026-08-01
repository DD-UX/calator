import type { StayRefModel } from '@calator/schemas/stay';
import { stays } from '@calator/db/schema';

/**
 * The columns `StayRefSchema` promises, as a Drizzle select shape.
 *
 * Every personal record — a review you wrote, a review a host wrote about you, a stay
 * waiting on your review — joins its stay for context. Selecting the whole `stays` row
 * would work and would also ship a description, an amenities array and a full image list
 * on every row of every one of those feeds.
 *
 * It lives in one place because the alternative is three column lists that agree today.
 *
 * `satisfies` and not an annotation: an annotation would flatten these to a common column
 * type and Drizzle would lose the row types it infers from them. This way the object stays
 * exactly as literal as Drizzle needs while a field added to the ref schema — or one left
 * here after being removed from it — fails to compile.
 */
export const STAY_REF_COLUMNS = {
  id: stays.id,
  slug: stays.slug,
  name: stays.name,
  type: stays.type,
  city: stays.city,
  country: stays.country,
  images: stays.images,
} satisfies Record<keyof StayRefModel, unknown>;
