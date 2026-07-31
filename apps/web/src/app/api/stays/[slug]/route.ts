import { eq, or } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import type { StayDetailResponseType } from '@calator/schemas/api';
import { stays, staySummaries } from '@calator/db/schema';

import { getDbWithForeignKeys } from '~/server/db.helpers.ts';
import { notFound } from '~/server/response.helpers.ts';
import { withRoute } from '~/server/route.helpers.ts';

interface StayParamsType {
  slug: string;
}

/**
 * GET /api/stays/[slug] — fetch a single stay with its summary.
 *
 * The route accepts either an id or a slug. The app navigates by slug (SEO-friendly URLs),
 * but both are supported. A missing stay returns 404.
 */
export const GET = withRoute<StayParamsType>(
  'GET /api/stays/[slug]',
  async (_req, context): Promise<NextResponse> => {
    const { slug } = await context.params;
    const db = await getDbWithForeignKeys();

    // Accept either slug or id
    const stay = await db.query.stays.findFirst({
      where: or(eq(stays.slug, slug), eq(stays.id, slug)),
    });

    if (stay === undefined) {
      return notFound('Stay not found.');
    }

    // Fetch the summary if one exists
    const summary = await db.query.staySummaries.findFirst({
      where: eq(staySummaries.stayId, stay.id),
    });

    return NextResponse.json({
      ...stay,
      summary: summary ?? null,
    } satisfies StayDetailResponseType);
  },
);
