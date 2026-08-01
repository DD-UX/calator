import { and, desc, eq, or, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import type { CreateReviewResponseType, ReviewsResponseType } from '@calator/schemas/api';
import { reviews, stays, users } from '@calator/db/schema';
import { ReviewsQuerySchema } from '@calator/schemas/api';
import { REVIEW_STATUS } from '@calator/schemas/constants';
import { moderateReviewBody } from '@calator/schemas/moderation';
import { CreateReviewInputSchema } from '@calator/schemas/review';

import { getDbWithForeignKeys } from '~/server/db.helpers.ts';
import { requireSessionUserId } from '~/server/identity.helpers.ts';
import { badRequest, notFound, unauthorized } from '~/server/response.helpers.ts';
import { withRoute } from '~/server/route.helpers.ts';

interface ReviewsParamsType {
  slug: string;
}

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

    const body = await req.json();
    const validated = CreateReviewInputSchema.safeParse(body);
    if (!validated.success) {
      return badRequest('Invalid review data.', validated.error);
    }

    const input = validated.data;

    // Resolve author identity server-side; writing a review requires a session
    const authorId = await requireSessionUserId();

    if (authorId === null) {
      return unauthorized('You must be signed in to write a review.');
    }

    const db = await getDbWithForeignKeys();

    // Find the stay
    const stay = await db.query.stays.findFirst({
      where: or(eq(stays.slug, slug), eq(stays.id, slug)),
    });

    if (stay === undefined) {
      return notFound('Stay not found.');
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
