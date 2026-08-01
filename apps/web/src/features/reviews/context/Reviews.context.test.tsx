import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ReviewsProvider, useReviews } from './Reviews.context.tsx';

/** The address bar, swappable — the current tab lives in it and nowhere else. */
const nav = vi.hoisted(() => ({ params: new URLSearchParams(), push: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: nav.push }),
  useSearchParams: () => nav.params,
}));

const sdk = vi.hoisted(() => ({
  getMe: vi.fn(),
  getReviewableStays: vi.fn(),
  getMyReviews: vi.fn(),
  getMyGuestReviews: vi.fn(),
}));

vi.mock('@calator/sdk/me', () => sdk);

/**
 * One `load` spy per feed, matched to the fetcher the provider passed in.
 *
 * Keying off the fetcher rather than call order is what lets the "About you feed is NOT
 * re-read after a write" assertion mean anything: three interchangeable spies would pass
 * that test while the provider refreshed the wrong two.
 */
const feed = vi.hoisted(() => ({
  toReview: vi.fn(),
  written: vi.fn(),
  aboutYou: vi.fn(),
}));

vi.mock('~/features/common/hooks/useAsyncResource.ts', () => {
  const loadByFetcher = new Map<unknown, () => void>([
    [sdk.getReviewableStays, feed.toReview],
    [sdk.getMyReviews, feed.written],
    [sdk.getMyGuestReviews, feed.aboutYou],
  ]);

  return {
    useAsyncResource: (fetcher: unknown) => ({
      status: 'idle',
      data: null,
      error: null,
      isFirstLoad: true,
      isRefreshing: false,
      load: loadByFetcher.get(fetcher),
    }),
  };
});

/** Captured rather than auto-run, so each test decides whether the screen has mounted. */
const initial = vi.hoisted(() => ({ callback: null as (() => void) | null }));

vi.mock('~/features/common/hooks/useInitialLoad.ts', () => ({
  useInitialLoad: (callback: () => void) => {
    initial.callback = callback;
  },
}));

function Harness() {
  const { tab, selectTab, onReviewWritten } = useReviews();

  return (
    <div>
      <span data-testid="tab">{tab}</span>
      <button type="button" onClick={() => selectTab('written')}>
        go written
      </button>
      <button type="button" onClick={() => selectTab('to-review')}>
        go to-review
      </button>
      <button type="button" onClick={() => selectTab('typo')}>
        go nowhere
      </button>
      <button type="button" onClick={() => void onReviewWritten()}>
        wrote one
      </button>
    </div>
  );
}

function renderProvider() {
  return render(
    <ReviewsProvider>
      <Harness />
    </ReviewsProvider>,
  );
}

describe('ReviewsProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    nav.params = new URLSearchParams();
    initial.callback = null;
  });

  it('reads the current tab out of the URL', () => {
    nav.params = new URLSearchParams('tab=about-you');

    renderProvider();

    expect(screen.getByTestId('tab')).toHaveTextContent('about-you');
  });

  it('falls back to "to review" when the URL says nothing, or says nonsense', () => {
    // The fallback is what makes a hand-edited or stale link land somewhere real instead
    // of on an empty screen.
    const { unmount } = renderProvider();
    expect(screen.getByTestId('tab')).toHaveTextContent('to-review');
    unmount();

    nav.params = new URLSearchParams('tab=the-good-one');
    renderProvider();
    expect(screen.getByTestId('tab')).toHaveTextContent('to-review');
  });

  it('loads all three feeds on mount, not one per tab', () => {
    // The whole point of the eager load: flicking between tabs must never spinner.
    renderProvider();

    expect(feed.toReview).not.toHaveBeenCalled();

    initial.callback?.();

    expect(feed.toReview).toHaveBeenCalledOnce();
    expect(feed.written).toHaveBeenCalledOnce();
    expect(feed.aboutYou).toHaveBeenCalledOnce();
  });

  it('pushes the tab into the URL when one is picked', async () => {
    renderProvider();

    await userEvent.click(screen.getByRole('button', { name: 'go written' }));

    expect(nav.push).toHaveBeenCalledWith('/reviews?tab=written', { scroll: false });
  });

  it('writes the default tab as a bare /reviews, so one screen has one address', async () => {
    nav.params = new URLSearchParams('tab=written');

    renderProvider();

    await userEvent.click(screen.getByRole('button', { name: 'go to-review' }));

    expect(nav.push).toHaveBeenCalledWith('/reviews', { scroll: false });
  });

  it('ignores a value that is not a tab instead of pushing an address nothing parses', async () => {
    // Radix hands `onValueChange` a bare string. Casting it would push `?tab=typo`, which
    // the parser then bounces back to the default — a tab click that silently moves you
    // somewhere else. Parsing means the click does nothing at all, which is honest.
    renderProvider();

    await userEvent.click(screen.getByRole('button', { name: 'go nowhere' }));

    expect(nav.push).not.toHaveBeenCalled();
  });

  it('refreshes the two feeds a new review changes, and not the third', async () => {
    // A written review leaves "To review" and appears in "Written". "About you" is
    // authored by hosts, so re-reading it would be a request whose answer is known.
    renderProvider();

    await userEvent.click(screen.getByRole('button', { name: 'wrote one' }));

    expect(feed.toReview).toHaveBeenCalledOnce();
    expect(feed.written).toHaveBeenCalledOnce();
    expect(feed.aboutYou).not.toHaveBeenCalled();
  });
});

describe('useReviews', () => {
  it('throws outside the provider rather than handing back a silent null', () => {
    // A tab rendered outside the provider would otherwise fail deep inside a destructure,
    // pointing at the wrong file.
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => render(<Harness />)).toThrow('useReviews must be used inside <ReviewsProvider>.');

    consoleError.mockRestore();
  });
});
