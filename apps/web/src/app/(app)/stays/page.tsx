import type { Metadata } from 'next';
import { Suspense } from 'react';

import { StaysContent } from '~/features/stays/components/StaysContent.tsx';
import { StaysGridSkeleton } from '~/features/stays/components/StaysGridSkeleton.tsx';

export const metadata: Metadata = {
  title: 'Search Stays',
  description: 'Browse and search available stays',
};

/**
 * The stays search page — the server shell, and nothing else.
 *
 * IT IS A SERVER COMPONENT BECAUSE OF `metadata`. Next reads `metadata` from server
 * components only, and silently ignores it everywhere else — a `'use client'` page that
 * exports it has no title and no error to tell you so. The search, filter and sort logic
 * needs hooks, so it lives in `StaysContent` and this file only composes.
 *
 * The Suspense boundary is required, not decorative: `StaysContent` calls
 * `useSearchParams`, which Next needs a boundary around to prerender the rest of the
 * route. The fallback carries the page's own container padding so the grid lands in the
 * same place it will occupy once the client takes over.
 */
export default function StaysPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto px-4 py-8">
          <StaysGridSkeleton />
        </div>
      }
    >
      <StaysContent />
    </Suspense>
  );
}
