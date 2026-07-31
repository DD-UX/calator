import type { Metadata } from 'next';

import { StayDetailsContent } from '~/features/stay-details/components/StayDetailsContent.tsx';

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;

  // Metadata is deliberately NOT fetched from the database — generating metadata
  // server-side for every detail page would defeat caching. The stay name is in the
  // slug (kebab-case), which is close enough for the title tag. Real SEO would pull
  // from static build-time data or a CDN edge cache, not a round-trip per render.
  const title = slug
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  // The bare subject, never `${title} · Călător`: the root layout's `'%s · Călător'`
  // template is applied to a child's string title, so spelling the brand out here would
  // render `Alfama Tile House · Călător · Călător`.
  return {
    title,
    description: `Book ${title} on Călător`,
  };
}

export default async function StayDetailPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const search = await searchParams;

  return <StayDetailsContent slug={slug} searchParams={search} />;
}
