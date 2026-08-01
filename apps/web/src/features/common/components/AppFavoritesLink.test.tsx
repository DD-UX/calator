import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeFavorite, makeStay } from '~/test/fixtures.ts';

import { FavoritesProvider } from '../context/Favorites.context.tsx';
import { AppFavoritesLink } from './AppFavoritesLink.tsx';
import { FavoriteButton } from './FavoriteButton.tsx';

const getFavorites = vi.fn();
const addFavorite = vi.fn();
const removeFavorite = vi.fn();

vi.mock('@calator/sdk/favorites', () => ({
  getFavorites: () => getFavorites(),
  addFavorite: (stayId: string) => addFavorite(stayId),
  removeFavorite: (stayId: string) => removeFavorite(stayId),
}));
// The rollback path toasts. Its wording is the context's subject, tested there; here it
// would only pull a real toaster into a test about a number.
vi.mock('@calator/ui/components/Toast', () => ({ toast: { error: vi.fn() } }));

const alfama = makeStay();
const porto = makeStay({ id: 'stay_porto', slug: 'porto-riverside', name: 'Porto Riverside' });

beforeEach(() => {
  vi.clearAllMocks();
  getFavorites.mockResolvedValue({ items: [] });
  addFavorite.mockResolvedValue(undefined);
  removeFavorite.mockResolvedValue(undefined);
});

/**
 * The REAL provider, not a mocked hook.
 *
 * The claim this component makes is "the number follows every heart in the app", and a
 * mocked `useFavorites` would let it pass while wired to nothing. Mounting the provider
 * with a heart beside the link tests the wire itself — which is the only part that can
 * actually break.
 */
function renderHeader() {
  return render(
    <FavoritesProvider>
      <AppFavoritesLink />
      <FavoriteButton stay={porto} />
    </FavoritesProvider>,
  );
}

describe('AppFavoritesLink', () => {
  it('is a real link to the favorites page', async () => {
    renderHeader();

    // An anchor, not a button that pushes: middle-click and open-in-new-tab live in the
    // href, and a header shortcut is exactly where people use them.
    expect(await screen.findByRole('link')).toHaveAttribute('href', '/favorites');
  });

  it('claims no count while the list is still in flight', () => {
    renderHeader();

    // "Favorites (0)" before the answer arrives is a statement about data nobody has.
    expect(screen.getByRole('link', { name: 'Favorites' })).toBeInTheDocument();
  });

  it('shows nothing at zero, because an empty badge is noise', async () => {
    renderHeader();

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Favorites (0)' })).toBeInTheDocument();
    });
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  it('puts the count in the label and hides the drawn number from the a11y tree', async () => {
    getFavorites.mockResolvedValue({ items: [makeFavorite(alfama)] });
    renderHeader();

    // Both halves matter: the number has to be announced once (the label) and drawn once
    // (the badge). Leaving the badge readable makes the control say "1, Favorites (1)".
    const link = await screen.findByRole('link', { name: 'Favorites (1)' });
    const badge = screen.getByText('1');

    expect(badge).toHaveAttribute('aria-hidden', 'true');
    expect(link).toContainElement(badge);
  });

  it('moves the instant a heart is toggled anywhere else in the app', async () => {
    renderHeader();
    await screen.findByRole('link', { name: 'Favorites (0)' });

    await userEvent.click(screen.getByRole('button', { name: /save porto riverside/i }));

    // Optimistic and shared: the badge must not wait for `PUT /api/favorites`, because it
    // is reading the very array the heart already updated. A header that fetched its own
    // count would still be showing zero here.
    expect(screen.getByRole('link', { name: 'Favorites (1)' })).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('follows the rollback back down when the write fails', async () => {
    addFavorite.mockRejectedValue(new Error('offline'));
    renderHeader();
    await screen.findByRole('link', { name: 'Favorites (0)' });

    await userEvent.click(screen.getByRole('button', { name: /save porto riverside/i }));

    // A count that stays optimistic after the server said no is a lie in the chrome of
    // every screen — worse than the heart's, which at least sits next to its own toast.
    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Favorites (0)' })).toBeInTheDocument();
    });
  });
});
