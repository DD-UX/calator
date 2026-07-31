import { render, screen } from '@testing-library/react';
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

    expect(
      screen.getByRole('button', { name: 'Account menu for Maya Santos' }),
    ).toBeInTheDocument();
  });

  it('declares that it opens a dialog, and whether it is open', async () => {
    render(<AppUserMenu />);
    const trigger = screen.getByRole('button', { name: /account menu/i });

    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });

  it('frames the simulation honestly instead of dressing it up as auth', async () => {
    render(<AppUserMenu />);
    await userEvent.click(screen.getByRole('button', { name: /account menu/i }));

    // The one place a user looks for their account is the one place this sentence has to
    // be — no real integrations, and mocks framed as mocks.
    expect(await screen.findByText('Demo account · no sign-in required')).toBeInTheDocument();
  });

  it('offers the two places an account can go', async () => {
    render(<AppUserMenu />);
    await userEvent.click(screen.getByRole('button', { name: /account menu/i }));

    expect(await screen.findByRole('link', { name: 'Browse stays' })).toHaveAttribute(
      'href',
      '/stays',
    );
    expect(screen.getByRole('link', { name: 'Favourites' })).toHaveAttribute('href', '/favorites');
  });

  it('leaves the demo through the context, never by writing the cookie itself', async () => {
    render(<AppUserMenu />);
    await userEvent.click(screen.getByRole('button', { name: /account menu/i }));
    await userEvent.click(await screen.findByRole('button', { name: /leave the demo/i }));

    // A client writing `document.cookie` would walk around the "identity is attached
    // server-side" rule by a different door.
    expect(leave).toHaveBeenCalledOnce();
  });

  it('shows the leave button as busy while the write is in flight', async () => {
    current = { user: makeUser(), isLoading: false, isPending: true };
    render(<AppUserMenu />);
    await userEvent.click(screen.getByRole('button', { name: /account menu/i }));

    // Every mutation has a designed pending state — a button that looks idle mid-request
    // invites the second click.
    expect(await screen.findByRole('button', { name: /leave the demo/i })).toBeDisabled();
  });
});
