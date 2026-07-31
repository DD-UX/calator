import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeStay } from '~/test/fixtures.ts';

import { FavoriteButton } from './FavoriteButton.tsx';

/**
 * The context is mocked rather than mounted, because what is under test here is the
 * BUTTON: does it name the right stay, does it report pressed state, and does it keep its
 * click away from the card it sits on. The optimistic write and its rollback are the
 * context's own subject and are tested there, once.
 */
const toggle = vi.fn();
const isFavorite = vi.fn(() => false);

vi.mock('../context/Favorites.context.tsx', () => ({
  useFavorites: () => ({ isFavorite, toggle }),
}));

beforeEach(() => {
  toggle.mockClear();
  isFavorite.mockReturnValue(false);
});

describe('FavoriteButton', () => {
  it('names the stay in its label, because a grid is twenty of these', () => {
    render(<FavoriteButton stay={makeStay({ name: 'Alfama Tile House' })} />);

    // Twenty controls all labelled "Save" tell a screen-reader user nothing about which
    // one they are on.
    expect(
      screen.getByRole('button', { name: 'Save Alfama Tile House to favourites' }),
    ).toBeInTheDocument();
  });

  it('flips the label to the action it would perform once saved', () => {
    isFavorite.mockReturnValue(true);
    render(<FavoriteButton stay={makeStay({ name: 'Alfama Tile House' })} />);

    expect(
      screen.getByRole('button', { name: 'Remove Alfama Tile House from favourites' }),
    ).toBeInTheDocument();
  });

  it('reports its state through aria-pressed, not through colour alone', () => {
    isFavorite.mockReturnValue(true);
    render(<FavoriteButton stay={makeStay()} />);

    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  });

  it('hands the whole stay to toggle, not just an id', async () => {
    // An optimistic insert has to produce a renderable row; an id alone would put a blank
    // card on the favorites page until the next load filled it in.
    const stay = makeStay();
    render(<FavoriteButton stay={stay} />);

    await userEvent.click(screen.getByRole('button'));

    expect(toggle).toHaveBeenCalledWith(stay);
  });

  it('does not let the click bubble to the card wrapped around it', async () => {
    const onAncestorClick = vi.fn();

    render(
      // The scaffold has to be a REACT ancestor with a REACT handler, because that is the
      // only vantage point from which `stopPropagation` is observable: React delegates to
      // the root container, so a native listener on an intermediate node fires before
      // React's handler has run at all. A shipped `<div onClick>` would be an a11y bug;
      // this one has no user to fail.
      /* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */
      <div onClick={onAncestorClick}>
        <FavoriteButton stay={makeStay()} />
      </div>,
    );

    await userEvent.click(screen.getByRole('button'));

    expect(toggle).toHaveBeenCalledOnce();
    expect(onAncestorClick).not.toHaveBeenCalled();
  });

  it('cancels the click as well as stopping it, because a card is a link end to end', () => {
    // `stopPropagation` alone is not the whole guard. On `StayCard` the anchor is a
    // SIBLING whose `after:inset-0` overlay covers the card, and this button clears it
    // only by sitting at `z-10` — a stacking order any ancestor can quietly invert by
    // creating a stacking context of its own. `preventDefault` is what makes the button
    // safe without depending on that: even if the click does reach the anchor, it cannot
    // navigate. Favouriting a stay must never open it.
    //
    // `fireEvent` rather than `userEvent` here only because it hands back the dispatch
    // result — `false` means the event was cancelled, which is the fact under test.
    render(<FavoriteButton stay={makeStay()} />);

    expect(fireEvent.click(screen.getByRole('button'))).toBe(false);
  });
});
