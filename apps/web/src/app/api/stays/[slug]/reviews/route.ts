import { and, desc, eq, or, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import type { CreateReviewResponseType, ReviewsResponseType } from '@calator/schemas/api';
import type { ReviewIneligibilityType } from '@calator/schemas/reviewable-stay';
import { bookings, reviews, stays, users } from '@calator/db/schema';
import { ReviewsQuerySchema } from '@calator/schemas/api';
import { REVIEW_STATUS } from '@calator/schemas/constants';
import { todayIso } from '@calator/schemas/date-range';
import { moderateReviewBody } from '@calator/schemas/moderation';
import { CreateReviewInputSchema } from '@calator/schemas/review';
import { checkReviewEligibility, REVIEW_INELIGIBILITY } from '@calator/schemas/reviewable-stay';

import { getDbWithForeignKeys } from '~/server/db.helpers.ts';
import { requireSessionUserId } from '~/server/identity.helpers.ts';
import { readJsonBody } from '~/server/request.helpers.ts';
import { badRequest, forbidden, notFound, unauthorized } from '~/server/response.helpers.ts';
import { withRoute } from '~/server/route.helpers.ts';

interface ReviewsParamsType {
  slug: string;
}

/**
 * What a refusal says out loud.
 *
 * The verdict carries a typed reason precisely so this map can exist: "you haven't stayed
 * here", "your trip hasn't finished" and "you already reviewed this" are three different
 * situations, and one generic "not allowed" would leave all three callers guessing which.
 *
 * Each sentence names the condition that would lift it, because an error a user cannot act
 * on is just a closed door. `Record` over the reason type, so adding a fourth reason to the
 * rule fails to compile here rather than shipping an `undefined` message.
 */
const REVIEW_REFUSAL_MESSAGE: Record<ReviewIneligibilityType, string> = {
  [REVIEW_INELIGIBILITY.never_booked]:
    'You can only review a stay you have booked. Book this place and tell us about it afterwards.',
  [REVIEW_INELIGIBILITY.stay_not_finished]:
    'You can review this stay once your trip is over — come back the day after you check out.',
  [REVIEW_INELIGIBILITY.already_reviewed]:
    'You have already reviewed this stay. Each guest gets one review per place.',
};

/**
 * GET /api/stays/[slug]/reviews — paginated list of published reviews for a stay.
 *
 * Only published reviews are returned — flagged reviews are hidden from the public list.
 */
export const GET = withRoute<ReviewsParamsType>(
  'GET /api/stays/[slug]/reviews',
  async (req, context): Promise<NextResponse> => {
    const { slug } = await context.params;
    const { searchParams } = req.nextUrl;

    const queryObject = Object.fromEntries(searchParams.entries());
    const validated = ReviewsQuerySchema.safeParse(queryObject);
    if (!validated.success) {
      return badRequest('Invalid query parameters.', validated.error);
    }

    const query = validated.data;
    const db = await getDbWithForeignKeys();

    // Find the stay
    const stay = await db.query.stays.findFirst({
      where: or(eq(stays.slug, slug), eq(stays.id, slug)),
    });

    if (stay === undefined) {
      return notFound('Stay not found.');
    }

    // Count total published reviews
    const [countResult] = await db
      .select({ count: sql<number>`COUNT(*)` })
      .from(reviews)
      .where(and(eq(reviews.stayId, stay.id), eq(reviews.status, REVIEW_STATUS.published)));

    const total = countResult?.count ?? 0;

    // Fetch the page of reviews with authors joined
    const offset = (query.page - 1) * query.pageSize;
    const reviewList = await db
      .select({
        review: reviews,
        author: users,
      })
      .from(reviews)
      .innerJoin(users, eq(reviews.authorId, users.id))
      .where(and(eq(reviews.stayId, stay.id), eq(reviews.status, REVIEW_STATUS.published)))
      .orderBy(desc(reviews.createdAt))
      .limit(query.pageSize)
      .offset(offset);

    return NextResponse.json({
      items: reviewList.map(({ review, author }) => ({
        ...review,
        author: { id: author.id, name: author.name, avatarUrl: author.avatarUrl },
      })),
      total,
      page: query.page,
      pageSize: query.pageSize,
    } satisfies ReviewsResponseType);
  },
);

/**
 * POST /api/stays/[slug]/reviews — create a new review.
 *
 * Returns a discriminated union on `outcome`:
 * - `published` (201) — the review passed moderation and carries the review itself.
 * - `held` (202) — the review was flagged and carries only a message.
 *
 * The author is resolved server-side from the cookie and must NOT be sent in the body.
 */
export const POST = withRoute<ReviewsParamsType>(
  'POST /api/stays/[slug]/reviews',
  async (req, context): Promise<NextResponse> => {
    const { slug } = await context.params;

    // Identity FIRST, body second — the same order `POST /api/bookings` uses, and for
    // the same reason: answering "your rating must be an integer" to someone with no
    // session hands out a readable map of the schema to a caller who cannot write
    // anything anyway. 401 is also the truer answer, since the request fails on identity
    // regardless of what the body says.
    const authorId = await requireSessionUserId();

    if (authorId === null) {
      return unauthorized('You must be signed in to write a review.');
    }

    const body = await readJsonBody(req);
    if (!body.ok) {
      return badRequest('Request body must be valid JSON.');
    }

    const validated = CreateReviewInputSchema.safeParse(body.value);
    if (!validated.success) {
      return badRequest('Invalid review data.', validated.error);
    }

    const input = validated.data;

    const db = await getDbWithForeignKeys();

    // Find the stay
    const stay = await db.query.stays.findFirst({
      where: or(eq(stays.slug, slug), eq(stays.id, slug)),
    });

    if (stay === undefined) {
      return notFound('Stay not found.');
    }

    /*
     * A review is earned by staying. Enforced HERE and not only in the UI, because the UI
     * decides what to offer and this decides what is true — and only one of those is
     * reachable with curl.
     *
     * The verdict comes from the same `checkReviewEligibility` that builds the "To review"
     * feed, so the tab can never offer a card this endpoint would refuse.
     */
    const myBookings = await db
      .select({ checkOut: bookings.checkOut, status: bookings.status })
      .from(bookings)
      .where(and(eq(bookings.userId, authorId), eq(bookings.stayId, stay.id)));

    // Any status counts, flagged included: a held review already spent this author's one
    // review of this stay, and letting them write another would queue a duplicate that a
    // moderator has to resolve.
    const existingReview = await db.query.reviews.findFirst({
      where: and(eq(reviews.stayId, stay.id), eq(reviews.authorId, authorId)),
    });

    const eligibility = checkReviewEligibility(
      { bookings: myBookings, alreadyReviewed: existingReview !== undefined },
      todayIso(),
    );

    if (!eligibility.eligible) {
      return forbidden(REVIEW_REFUSAL_MESSAGE[eligibility.reason]);
    }

    // Moderate the review body
    const verdict = moderateReviewBody(input.body);

    // Insert the review
    const reviewId = `rev_${crypto.randomUUID()}`;
    const createdAt = new Date().toISOString();

    await db.insert(reviews).values({
      id: reviewId,
      stayId: stay.id,
      authorId,
      rating: input.rating,
      body: input.body,
      status: verdict.status,
      createdAt,
    });

    // Fetch the author for the response
    const author = await db.query.users.findFirst({
      where: eq(users.id, authorId),
    });

    if (author === undefined) {
      return notFound('Author not found.');
    }

    // If held, return 202 with only a message
    if (verdict.status === REVIEW_STATUS.flagged) {
      return NextResponse.json(
        {
          outcome: 'held',
          message:
            'Your review has been submitted and is being reviewed. It will appear once approved.',
        } satisfies CreateReviewResponseType,
        { status: 202 },
      );
    }

    // If published, return 201 with the full review
    return NextResponse.json(
      {
        outcome: 'published',
        review: {
          id: reviewId,
          stayId: stay.id,
          authorId,
          rating: input.rating,
          body: input.body,
          status: verdict.status,
          createdAt,
          author: { id: author.id, name: author.name, avatarUrl: author.avatarUrl },
        },
      } satisfies CreateReviewResponseType,
      { status: 201 },
    );
  },
);
