import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeUser } from '~/test/fixtures.ts';

import type { CurrentUserContextType } from '../context/CurrentUser.context.tsx';
import { AppUserMenu } from './AppUserMenu.tsx';

const leave = vi.fn();
let current: Pick<CurrentUserContextType, 'user' | 'isLoading' | 'isPending'>;

vi.mock('../context/CurrentUser.context.tsx', () => ({
  useCurrentUser: () => ({ ...current, leave, enter: vi.fn() }),
}));

beforeEach(() => {
  leave.mockClear().mockResolvedValue(undefined);
  current = { user: makeUser(), isLoading: false, isPending: false };
});

/** Open the menu and hand back the trigger, which most tests then need again. */
async function openMenu() {
  const trigger = screen.getByRole('button', { name: /account menu/i });
  await userEvent.click(trigger);
  return trigger;
}

describe('AppUserMenu', () => {
  it("holds the avatar's exact space while the user is still loading", () => {
    current = { user: null, isLoading: true, isPending: false };
    const { container } = render(<AppUserMenu />);

    // A structural twin, not a spinner: the header must not reflow the instant
    // `GET /api/me` answers. Skeletons are the anti-shift tool; the delayed flag is the
    // anti-strobe tool, and this is not the job for it.
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders nothing at all once we know there is no user', () => {
    current = { user: null, isLoading: false, isPending: false };
    const { container } = render(<AppUserMenu />);

    // Not a skeleton forever — a placeholder that never resolves is a broken header.
    expect(container).toBeEmptyDOMElement();
  });

  it('names the person in the trigger, so the control describes itself', () => {
    render(<AppUserMenu />);

    // The name is visible only from `md` up, so the label is what carries it on a phone —
    // and it CONTAINS the visible text, which is what keeps voice control able to say it.
    expect(
      screen.getByRole('button', { name: 'Account menu for Maya Santos' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Maya Santos')).toBeInTheDocument();
  });

  it('declares itself a menu, not a dialog', async () => {
    // WHY: this was a Sheet, which announced `dialog` and took the whole screen to offer
    // three rows. The role is the honest description of the weight of the thing.
    render(<AppUserMenu />);
    const trigger = await openMenu();

    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(await screen.findByRole('menu')).toBeInTheDocument();
  });

  it('frames the simulation honestly instead of dressing it up as auth', async () => {
    render(<AppUserMenu />);
    await openMenu();

    // The one place a user looks for their account is the one place this sentence has to
    // be — no real integrations, and mocks framed as mocks.
    expect(await screen.findByText(/demo account · no sign-in required/i)).toBeInTheDocument();
  });

  it('offers the two account destinations as real links', async () => {
    // WHY: a row that navigates keeps its href — middle-click, open-in-new-tab and the
    // announced destination all live there, and a div that calls router.push has none of
    // them while looking identical.
    render(<AppUserMenu />);
    await openMenu();

    const reviews = await screen.findByRole('menuitem', { name: 'My Reviews' });
    expect(reviews).toHaveAttribute('href', '/reviews');
    expect(screen.getByRole('menuitem', { name: 'Favorites' })).toHaveAttribute(
      'href',
      '/favorites',
    );
  });

  it('closes on Escape and hands focus back to the trigger', async () => {
    // WHY: keyboard operability is the whole reason to use the menu primitive rather than
    // three styled divs. Focus that lands nowhere after Esc strands a keyboard user in the
    // header.
    render(<AppUserMenu />);
    const trigger = await openMenu();
    await screen.findByRole('menu');

    await userEvent.keyboard('{Escape}');

    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      expect(document.activeElement).toBe(trigger);
    });
  });

  it('logs out through the context, never by writing the cookie itself', async () => {
    render(<AppUserMenu />);
    await openMenu();
    await userEvent.click(await screen.findByRole('menuitem', { name: /log out/i }));

    // A client writing `document.cookie` would walk around the "identity is attached
    // server-side" rule by a different door.
    expect(leave).toHaveBeenCalledOnce();
  });

  it('refuses a second log out while the first is still in flight', async () => {
    current = { user: makeUser(), isLoading: false, isPending: true };
    render(<AppUserMenu />);
    await openMenu();

    const logOut = await screen.findByRole('menuitem', { name: /log out/i });
    expect(logOut).toHaveAttribute('data-disabled');

    await userEvent.click(logOut);
    expect(leave).not.toHaveBeenCalled();
  });
});
