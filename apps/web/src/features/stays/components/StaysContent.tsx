'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';

import type { StaysQueryType } from '@calator/schemas/api';
import type { StaySortType } from '@calator/schemas/constants';
import { getStays } from '@calator/sdk/stays';
import { Button } from '@calator/ui/components/Button';
import { FlexItem } from '@calator/ui/components/FlexItem';

import { StateEmpty } from '~/features/common/components/StateEmpty.tsx';
import { StateError } from '~/features/common/components/StateError.tsx';
import {
  parseStaysQuery,
  readTripParams,
  staysQueryToSearchParams,
} from '~/features/common/helpers/search-params.helpers.ts';
import { useAsyncResource } from '~/features/common/hooks/useAsyncResource.ts';
import { useInitialLoad } from '~/features/common/hooks/useInitialLoad.ts';

import { StaysFilterSheet } from './StaysFilterSheet.tsx';
import { StaysGrid } from './StaysGrid.tsx';
import { StaysGridSkeleton } from './StaysGridSkeleton.tsx';
import { StaysPagination } from './StaysPagination.tsx';
import { StaysSearchInput } from './StaysSearchInput.tsx';
import { StaysSortSelect } from './StaysSortSelect.tsx';

/**
 * The stays search page content — text search, filters, sort, pagination.
 *
 * URL STATE IS THE SOURCE OF TRUTH: applied filter/sort/search state lives in the URL,
 * so a search is shareable and the back button restores it. Only APPLIED state reaches
 * the URL — the filter panel holds draft edits locally until Apply is pressed.
 *
 * TEXT SEARCH: debounced (~300ms) and written directly to the URL once typing pauses.
 * It is still "applied" state, just applied on a timer instead of on a button press.
 *
 * IMPERATIVE FETCH: `useAsyncResource` + `useInitialLoad` is the sanctioned pattern.
 * The ONE `useEffect` is inside `useInitialLoad`, and it triggers the initial fetch
 * only. Everything else — filter changes, pagination — calls `load()` imperatively.
 */
export function StaysContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Parse applied state from URL.
  const query = parseStaysQuery(searchParams);
  const trip = readTripParams(searchParams);

  // The fetch.
  const resource = useAsyncResource((signal) => getStays(query, signal));

  /*
   * KEYED ON THE APPLIED QUERY, AND THAT IS NOT A LOOPHOLE IN THE IMPERATIVE-FIRST RULE.
   *
   * REGRESSION this fixed: the load was keyed on nothing, so it ran once on mount and
   * never again. Every handler here pushes a new URL and returns — so searching,
   * filtering, sorting and paging all rewrote the address bar while the grid below sat
   * frozen on the first result set. The page looked broken in the one way a search page
   * cannot afford to.
   *
   * The obvious repair — call `load()` inside each handler — is wrong twice over. It
   * would fetch the PREVIOUS query, because `load` reads a fetcher that still closes
   * over the `query` of the render it was created in; and it would miss the back button
   * entirely, which changes the applied state with no handler running at all. On this
   * page the URL IS the state, so the URL is what the fetch must follow.
   *
   * Serialized through `staysQueryToSearchParams` rather than `searchParams.toString()`
   * so the key is the PARSED query and nothing else: normalized order, defaults filled
   * in, and anything the schema does not recognise left out. A raw query string would
   * re-fetch on `?utm_source=`, and would treat `?page=1&q=x` and `?q=x&page=1` as two
   * different searches. The trip dates are deliberately IN the key — `/api/stays`
   * filters availability by them, so choosing dates genuinely is a different search.
   */
  useInitialLoad(resource.load, [staysQueryToSearchParams(query).toString()]);

  // Update the URL with new query state.
  const updateQuery = useCallback(
    (updates: Partial<StaysQueryType>) => {
      const newQuery = { ...query, ...updates };
      const newParams = staysQueryToSearchParams(newQuery);
      router.push(`/stays?${newParams.toString()}`);
    },
    [query, router],
  );

  // Refresh the results by calling load() directly.
  const refresh = useCallback(() => {
    void resource.load();
  }, [resource]);

  const handleSearch = useCallback(
    (q: string) => {
      updateQuery({ q: q || undefined, page: 1 });
    },
    [updateQuery],
  );

  const handleSortChange = useCallback(
    (sort: StaySortType) => {
      updateQuery({ sort, page: 1 });
    },
    [updateQuery],
  );

  const handleFilterApply = useCallback(
    (filters: Pick<StaysQueryType, 'type' | 'city' | 'minPrice' | 'maxPrice' | 'guests'>) => {
      updateQuery({ ...filters, page: 1 });
    },
    [updateQuery],
  );

  const handleFilterClear = useCallback(() => {
    updateQuery({
      q: undefined,
      type: undefined,
      city: undefined,
      minPrice: undefined,
      maxPrice: undefined,
      guests: undefined,
      page: 1,
    });
  }, [updateQuery]);

  const handlePageChange = useCallback(
    (page: number) => {
      updateQuery({ page });
    },
    [updateQuery],
  );

  const stays = resource.data?.items ?? [];
  const total = resource.data?.total ?? 0;
  const isReady = !resource.isFirstLoad && !resource.error;

  return (
    <FlexItem direction="col" gap="lg" className="container mx-auto px-4 py-8">
      {/*
       * THE CHROME RENDERS ONCE, ABOVE THE SWITCH. Search, filters and sort are the way
       * OUT of an empty result set or a failed request, so they cannot be inside the
       * branch that the failure replaces. Only the results region below reacts to state.
       */}
      <FlexItem direction="col" gap="md">
        <h2 className="text-ink text-2xl font-semibold">Search Stays</h2>

        {/*
         * Search + sort toolbar: on md:+ they share a row, with search filling available
         * width and sort right-aligned. On mobile they wrap as a designed stack with
         * consistent gap.
         */}
        <FlexItem align="center" gap="md" className="flex-wrap">
          <StaysSearchInput
            value={query.q ?? ''}
            onSearch={handleSearch}
            className="min-w-0 flex-1"
          />
          <StaysSortSelect
            value={query.sort}
            onValueChange={handleSortChange}
            className="w-full md:w-64"
          />
        </FlexItem>
      </FlexItem>

      <FlexItem gap="lg" align="start">
        <StaysFilterSheet
          filters={{
            type: query.type,
            city: query.city,
            minPrice: query.minPrice,
            maxPrice: query.maxPrice,
            guests: query.guests,
          }}
          onApply={handleFilterApply}
          onClear={handleFilterClear}
        />

        <FlexItem direction="col" gap="md" grow>
          <FlexItem align="center" className="flex-wrap gap-4">
            {resource.isFirstLoad && <p className="text-ink-muted text-sm">Loading stays…</p>}
            {isReady && (
              <p className="text-ink-muted text-xs tracking-wide uppercase">
                {total} {total === 1 ? 'stay' : 'stays'} found
              </p>
            )}
          </FlexItem>

          {resource.isFirstLoad && <StaysGridSkeleton />}

          {/* `level={3}`: this page already opened with `<h2>Search Stays</h2>`. */}
          {resource.error && <StateError error={resource.error} onRetry={refresh} level={3} />}

          {/*
           * REFRESHING: the previous grid stays on screen, dimmed, with an inline pending
           * line. Replacing results already being read with a skeleton is a worse answer
           * than showing them slightly stale for a moment.
           */}
          {isReady && resource.isRefreshing && (
            <p className="text-ink-muted text-sm">Updating results…</p>
          )}

          {isReady && stays.length === 0 && (
            <StateEmpty
              title="No stays found"
              description="Try adjusting your filters or search terms."
              action={
                <Button variant="secondary" onClick={handleFilterClear}>
                  Clear all filters
                </Button>
              }
              level={3}
            />
          )}

          {isReady && stays.length > 0 && (
            <>
              <StaysGrid
                stays={stays}
                trip={trip}
                className={resource.isRefreshing ? 'opacity-60' : ''}
              />
              <StaysPagination
                page={query.page}
                pageSize={query.pageSize}
                total={total}
                onPageChange={handlePageChange}
              />
            </>
          )}
        </FlexItem>
      </FlexItem>
    </FlexItem>
  );
}
