import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@calator/sdk/errors';

import { makeFavorite, makeStay } from '~/test/fixtures.ts';

import { FavoritesProvider, useFavorites } from './Favorites.context.tsx';

const getFavorites = vi.fn();
const addFavorite = vi.fn();
const removeFavorite = vi.fn();
const toastError = vi.fn();

vi.mock('@calator/sdk/favorites', () => ({
  getFavorites: () => getFavorites(),
  addFavorite: (stayId: string) => addFavorite(stayId),
  removeFavorite: (stayId: string) => removeFavorite(stayId),
}));
vi.mock('@calator/ui/components/Toast', () => ({
  toast: { error: (message: string) => toastError(message) },
}));

const alfama = makeStay();
const porto = makeStay({ id: 'stay_porto', slug: 'porto-riverside', name: 'Porto Riverside' });

function FavoritesProbe() {
  const { favorites, isFavorite, toggle, remove, isLoading, error } = useFavorites();

  return (
    <>
      <p data-testid="state">{isLoading ? 'loading' : error ? 'error' : 'ready'}</p>
      <p data-testid="names">{favorites.map((favorite) => favorite.stay.name).join(',')}</p>
      <p data-testid="alfama">{String(isFavorite(alfama.id))}</p>
      <button type="button" onClick={() => void toggle(porto)}>
        toggle porto
      </button>
      <button type="button" onClick={() => void remove(alfama.id)}>
        remove alfama
      </button>
    </>
  );
}

function renderProvider(enabled = true) {
  return render(
    <FavoritesProvider enabled={enabled}>
      <FavoritesProbe />
    </FavoritesProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  getFavorites.mockResolvedValue({ items: [makeFavorite(alfama)] });
  addFavorite.mockResolvedValue(undefined);
  removeFavorite.mockResolvedValue(undefined);
});

describe('FavoritesProvider', () => {
  it('answers both questions from one request', async () => {
    renderProvider();

    // `GET /api/favorites` returns the stays, not just ids — so the hearts on every card
    // and the favorites page read the same list. Two sources would be two chances for a
    // card and the page it sits on to disagree.
    await waitFor(() => expect(screen.getByTestId('names')).toHaveTextContent('Alfama Tile House'));
    expect(screen.getByTestId('alfama')).toHaveTextContent('true');
    expect(getFavorites).toHaveBeenCalledOnce();
  });

  it('makes no request at all when there is nobody to have favourites', async () => {
    renderProvider(false);

    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('ready'));
    expect(getFavorites).not.toHaveBeenCalled();
  });

  it('keeps a failed load as state instead of shouting about it', async () => {
    getFavorites.mockRejectedValue(ApiError.fromUnknownErrorResponse(500, 'boom'));
    renderProvider();

    // Kept, not toasted: the favorites PAGE renders this through `StateError`. A toast on
    // every screen that merely draws hearts is noise about a request nobody asked for.
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('error'));
    expect(toastError).not.toHaveBeenCalled();
  });

  it('fills the heart before the server has answered', async () => {
    // The optimistic half. A heart that waits for a round trip feels broken.
    let resolveWrite: () => void = () => {};
    addFavorite.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveWrite = resolve;
      }),
    );

    renderProvider();
    await waitFor(() => expect(screen.getByTestId('names')).toHaveTextContent('Alfama'));

    await userEvent.click(screen.getByRole('button', { name: 'toggle porto' }));

    expect(screen.getByTestId('names')).toHaveTextContent('Porto Riverside');
    resolveWrite();
  });

  it('prepends the optimistic row where the real one will land', async () => {
    renderProvider();
    await waitFor(() => expect(screen.getByTestId('names')).toHaveTextContent('Alfama'));

    await userEvent.click(screen.getByRole('button', { name: 'toggle porto' }));

    // The server orders newest first. Appending would make the row jump on the next load.
    await waitFor(() =>
      expect(screen.getByTestId('names')).toHaveTextContent('Porto Riverside,Alfama Tile House'),
    );
  });

  it('puts the list back and says so when the write fails', async () => {
    // The other half, and the point of the whole design: a heart that lies when the round
    // trip fails IS broken.
    addFavorite.mockRejectedValue(ApiError.fromUnknownErrorResponse(500, 'boom'));
    renderProvider();
    await waitFor(() => expect(screen.getByTestId('names')).toHaveTextContent('Alfama'));

    await userEvent.click(screen.getByRole('button', { name: 'toggle porto' }));

    await waitFor(() =>
      expect(screen.getByTestId('names')).toHaveTextContent(/^Alfama Tile House$/),
    );
    expect(toastError).toHaveBeenCalledWith('That did not save. Try again.');
  });

  it('tells an unauthenticated visitor what to do about it', async () => {
    addFavorite.mockRejectedValue(ApiError.fromUnknownErrorResponse(401, 'nope'));
    renderProvider();
    await waitFor(() => expect(screen.getByTestId('names')).toHaveTextContent('Alfama'));

    await userEvent.click(screen.getByRole('button', { name: 'toggle porto' }));

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith('Enter the demo account to save favourites.'),
    );
  });

  it('toggles off through DELETE, never through a toggle endpoint', async () => {
    renderProvider();
    await waitFor(() => expect(screen.getByTestId('alfama')).toHaveTextContent('true'));

    await userEvent.click(screen.getByRole('button', { name: 'remove alfama' }));

    // Addressed writes: a retry after a flaky network must not become the opposite of
    // what was asked for.
    await waitFor(() => expect(removeFavorite).toHaveBeenCalledWith(alfama.id));
    expect(screen.getByTestId('alfama')).toHaveTextContent('false');
  });

  it('ignores a double click rather than firing two writes for one heart', async () => {
    let resolveWrite: () => void = () => {};
    addFavorite.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveWrite = resolve;
      }),
    );

    renderProvider();
    await waitFor(() => expect(screen.getByTestId('names')).toHaveTextContent('Alfama'));

    const button = screen.getByRole('button', { name: 'toggle porto' });
    await userEvent.click(button);
    await userEvent.click(button);

    expect(addFavorite).toHaveBeenCalledOnce();
    resolveWrite();
  });

  it('refuses to work outside its provider instead of silently doing nothing', () => {
    expect(() => render(<FavoritesProbe />)).toThrow(/FavoritesProvider/);
  });
});
