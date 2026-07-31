import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { makeFavorite, makeStay } from '~/test/fixtures.ts';

import { FavoritesContent } from './FavoritesContent.tsx';

const useFavoritesMock = vi.fn();

vi.mock('~/features/common/context/Favorites.context.tsx', () => ({
  useFavorites: () => useFavoritesMock(),
}));

// The heart has its own tests; here it only needs to exist.
vi.mock('~/features/common/components/FavoriteButton.tsx', () => ({
  FavoriteButton: () => <button type="button">heart</button>,
}));

const alfama = makeStay();
const porto = makeStay({ id: 'stay_porto', slug: 'porto-riverside', name: 'Porto Riverside' });

describe('FavoritesContent', () => {
  it('shows structural skeletons on first load, not the delayed-flag spinner', () => {
    // The delayed flag is the anti-strobe tool for mutations; skeletons are the anti-shift
    // tool for initial load. This screen never uses `useDelayedFlag`.
    useFavoritesMock.mockReturnValue({
      favorites: [],
      isLoading: true,
      error: null,
      reload: vi.fn(),
    });

    render(<FavoritesContent />);

    expect(screen.getByText('Your Favorites')).toBeInTheDocument();
    // StayCardSkeleton renders Skeleton components, which are aria-hidden.
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('renders the error state with retry when the context holds a failed load', async () => {
    // The context deliberately keeps a failed load as state instead of toasting it,
    // precisely so this page can render it properly — a request nobody asked for should
    // not shout on every screen that merely renders hearts.
    const reload = vi.fn();
    useFavoritesMock.mockReturnValue({
      favorites: [],
      isLoading: false,
      error: new Error('boom'),
      reload,
    });

    render(<FavoritesContent />);

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('That did not load')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(reload).toHaveBeenCalledOnce();
  });

  it('renders the empty state with a link to browse stays when there are no favorites', () => {
    // Someone with no favorites needs somewhere to go, not a shrug. The action is a link
    // to `/stays`, where things TO favorite live.
    useFavoritesMock.mockReturnValue({
      favorites: [],
      isLoading: false,
      error: null,
      reload: vi.fn(),
    });

    render(<FavoritesContent />);

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('No favorites yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse stays' })).toHaveAttribute('href', '/stays');
  });

  it('renders a grid of stay cards when there are favorites', () => {
    // Each favorite carries its whole stay, so the cards render immediately with no
    // second fetch. The heart on each card reads the same context, so a card and the page
    // can never disagree.
    useFavoritesMock.mockReturnValue({
      favorites: [makeFavorite(alfama), makeFavorite(porto)],
      isLoading: false,
      error: null,
      reload: vi.fn(),
    });

    render(<FavoritesContent />);

    expect(screen.getByText('Alfama Tile House')).toBeInTheDocument();
    expect(screen.getByText('Porto Riverside')).toBeInTheDocument();
    expect(screen.getByText('2 stays saved')).toBeInTheDocument();
  });

  it('says "stay" once and "stays" otherwise in the count', () => {
    useFavoritesMock.mockReturnValue({
      favorites: [makeFavorite(alfama)],
      isLoading: false,
      error: null,
      reload: vi.fn(),
    });

    const { rerender } = render(<FavoritesContent />);
    expect(screen.getByText('1 stay saved')).toBeInTheDocument();

    useFavoritesMock.mockReturnValue({
      favorites: [makeFavorite(alfama), makeFavorite(porto)],
      isLoading: false,
      error: null,
      reload: vi.fn(),
    });

    rerender(<FavoritesContent />);
    expect(screen.getByText('2 stays saved')).toBeInTheDocument();
  });

  it('titles the page at h2, not h1 — the brand owns h1', () => {
    // `<h1>` is reserved for the brand (AGENTS.md). AppHeader deliberately renders no
    // heading, so this page owns its own — but it starts at `<h2>`.
    useFavoritesMock.mockReturnValue({
      favorites: [],
      isLoading: false,
      error: null,
      reload: vi.fn(),
    });

    render(<FavoritesContent />);

    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Your Favorites' })).toBeInTheDocument();
  });
});
