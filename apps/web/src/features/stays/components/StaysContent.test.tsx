import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useInitialLoad } from '~/features/common/hooks/useInitialLoad.ts';

import { StaysContent } from './StaysContent.tsx';

/** The address bar, swappable — this page's whole state lives in it. */
const nav = vi.hoisted(() => ({ params: new URLSearchParams() }));

// Mock Next.js navigation hooks
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
  useSearchParams: () => nav.params,
}));

// Mock SDK
vi.mock('@calator/sdk/stays', () => ({
  getStays: vi.fn(),
}));

// Mock child components
vi.mock('./StaysFilterSheet.tsx', () => ({
  StaysFilterSheet: () => <div data-testid="filter-sheet" />,
}));

vi.mock('./StaysGrid.tsx', () => ({
  StaysGrid: () => <div data-testid="grid" />,
}));

vi.mock('./StaysGridSkeleton.tsx', () => ({
  StaysGridSkeleton: () => <div data-testid="grid-skeleton" />,
}));

vi.mock('./StaysPagination.tsx', () => ({
  StaysPagination: () => <div data-testid="pagination" />,
}));

vi.mock('./StaysSearchInput.tsx', () => ({
  StaysSearchInput: () => <div data-testid="search-input" />,
}));

vi.mock('./StaysSortSelect.tsx', () => ({
  StaysSortSelect: () => <div data-testid="sort-select" />,
}));

vi.mock('~/features/common/components/StateEmpty.tsx', () => ({
  StateEmpty: () => <div data-testid="state-empty" />,
}));

vi.mock('~/features/common/components/StateError.tsx', () => ({
  StateError: () => <div data-testid="state-error" />,
}));

vi.mock('~/features/common/hooks/useAsyncResource.ts', () => ({
  useAsyncResource: () => ({
    isFirstLoad: true,
    isRefreshing: false,
    error: null,
    data: null,
    load: vi.fn(),
  }),
}));

vi.mock('~/features/common/hooks/useInitialLoad.ts', () => ({
  useInitialLoad: vi.fn(),
}));

/**
 * What the page told `useInitialLoad` to key its fetch on, on the most recent render.
 *
 * Read through a helper rather than `mock.calls.at(-1)!` so a page that stopped calling
 * the hook at all fails with that sentence instead of a `TypeError` three lines later.
 */
function lastFetchKey(): unknown {
  const { calls } = vi.mocked(useInitialLoad).mock;
  const key = calls[calls.length - 1]?.[1];

  expect(key, 'StaysContent must key its fetch on the applied query').toBeDefined();

  return key;
}

describe('StaysContent', () => {
  it('renders the page heading', () => {
    // Why this matters: every page starts with a descriptive h2.
    render(<StaysContent />);

    expect(screen.getByRole('heading', { name: /search stays/i })).toBeInTheDocument();
  });

  it('renders all chrome components once regardless of state', () => {
    // Why this matters: the chrome (search, filters, sort) must not be duplicated.
    render(<StaysContent />);

    expect(screen.getByTestId('search-input')).toBeInTheDocument();
    expect(screen.getByTestId('filter-sheet')).toBeInTheDocument();
    expect(screen.getByTestId('sort-select')).toBeInTheDocument();
  });

  it('shows the skeleton on first load', () => {
    // Why this matters: first-load skeleton prevents layout shift.
    render(<StaysContent />);

    expect(screen.getByTestId('grid-skeleton')).toBeInTheDocument();
  });

  it('keys the fetch to the applied query, so a new URL is a new search', () => {
    /*
     * REGRESSION: the load was keyed on nothing, so it ran once on mount and never
     * again. Every handler on this page pushes a URL and returns — so searching,
     * filtering, sorting and paging all rewrote the address bar while the grid sat
     * frozen on the first result set.
     */
    nav.params = new URLSearchParams('q=lisbon&page=2');
    render(<StaysContent />);
    const before = lastFetchKey();

    nav.params = new URLSearchParams('q=porto&page=2');
    render(<StaysContent />);
    const after = lastFetchKey();

    expect(after).not.toEqual(before);
  });

  it('ignores params the search schema does not own', () => {
    // The key is the PARSED query, not the raw query string, so a tracking param
    // tacked onto a shared link cannot make the page fetch the same search twice.
    nav.params = new URLSearchParams('q=lisbon');
    render(<StaysContent />);
    const before = lastFetchKey();

    nav.params = new URLSearchParams('q=lisbon&utm_source=newsletter');
    render(<StaysContent />);
    const after = lastFetchKey();

    expect(after).toEqual(before);
  });
});
