import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@calator/sdk/errors';

import { makeUser } from '~/test/fixtures.ts';

import { CurrentUserProvider, useCurrentUser } from './CurrentUser.context.tsx';

const getMe = vi.fn();
const enterSession = vi.fn();
const leaveSession = vi.fn();
const push = vi.fn();
const refresh = vi.fn();

vi.mock('@calator/sdk/me', () => ({ getMe: () => getMe() }));
vi.mock('@calator/sdk/session', () => ({
  enterSession: () => enterSession(),
  leaveSession: () => leaveSession(),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, refresh }) }));

function UserProbe() {
  const { user, isLoading, isPending, enter, leave } = useCurrentUser();

  return (
    <>
      <p data-testid="who">{isLoading ? 'loading' : (user?.name ?? 'nobody')}</p>
      <p data-testid="pending">{String(isPending)}</p>
      {/*
        The `.catch` is the probe swallowing what a real caller would show a toast for —
        without it a deliberately-rejecting test becomes an unhandled rejection that fails
        an unrelated test file.
      */}
      <button type="button" onClick={() => void enter().catch(() => {})}>
        enter
      </button>
      <button type="button" onClick={() => void leave().catch(() => {})}>
        leave
      </button>
    </>
  );
}

function renderProvider() {
  return render(
    <CurrentUserProvider>
      <UserProbe />
    </CurrentUserProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  getMe.mockResolvedValue(makeUser());
  enterSession.mockResolvedValue(makeUser());
  leaveSession.mockResolvedValue(undefined);
});

describe('CurrentUserProvider', () => {
  it('fetches the user over the wire instead of taking it as a prop', async () => {
    renderProvider();

    // The server layout knows the cookie is there and COULD look the record up — this
    // asserts it doesn't. A user is domain data, and domain data crosses the wire through
    // the SDK; a layout reading `@calator/db` for an avatar is how RSC fetching gets in
    // through the side door.
    await waitFor(() => expect(screen.getByTestId('who')).toHaveTextContent('Maya Santos'));
    expect(getMe).toHaveBeenCalledOnce();
  });

  it('asks who you are even with no session, because that is what the gate shows', async () => {
    // REGRESSION: this provider took a `hasSession` prop and skipped the fetch when it was
    // false, on the reasoning that a request which "can only 401" should not be made.
    // `/api/me` does not 401 — with no cookie it answers with the demo account. So the
    // welcome gate, whose entire job is to say whose name is on the button, rendered no
    // avatar and no name, and the skipped request was the reason.
    renderProvider();

    await waitFor(() => expect(screen.getByTestId('who')).toHaveTextContent('Maya Santos'));
    expect(getMe).toHaveBeenCalledOnce();
  });

  it('starts in a loading state, because it always is', () => {
    renderProvider();

    // The fetch runs on mount every time, so the first paint is genuinely pending. Were
    // this `false`, the gate would flash "nobody" — and a skeleton that never appears is
    // worse than no skeleton, because the layout jumps when the answer lands.
    expect(screen.getByTestId('who')).toHaveTextContent('loading');
  });

  it('treats a stale cookie as signed out rather than as an error', async () => {
    // A cookie naming a user the seed no longer has is stale, not broken. Sending the
    // visitor back through the gate reissues it; an error screen strands them.
    getMe.mockRejectedValue(ApiError.fromUnknownErrorResponse(404, 'no such user'));
    renderProvider();

    await waitFor(() => expect(screen.getByTestId('who')).toHaveTextContent('nobody'));
  });

  it('adopts the user that entering returns, without a second round trip', async () => {
    renderProvider();
    await waitFor(() => expect(screen.getByTestId('who')).toHaveTextContent('Maya Santos'));
    getMe.mockClear();

    await userEvent.click(screen.getByRole('button', { name: 'enter' }));

    // `enterSession()` responds with the user it just wrote the cookie for, so re-asking
    // `/api/me` would be a round trip for an answer already in hand.
    await waitFor(() => expect(screen.getByTestId('who')).toHaveTextContent('Maya Santos'));
    expect(getMe).not.toHaveBeenCalled();
  });

  it('re-renders the server shell on leaving, not just the client route', async () => {
    renderProvider();
    await waitFor(() => expect(screen.getByTestId('who')).toHaveTextContent('Maya Santos'));

    await userEvent.click(screen.getByRole('button', { name: 'leave' }));

    await waitFor(() => expect(screen.getByTestId('who')).toHaveTextContent('nobody'));
    // `refresh()` as well as `push()`: the shell branches on the cookie server-side, so
    // without it the app chrome keeps standing around the person who just left.
    expect(refresh).toHaveBeenCalledOnce();
    expect(push).toHaveBeenCalledWith('/');
  });

  it('clears the pending flag even when the write throws', async () => {
    // The `finally` this covers is the difference between a recoverable failure and a
    // button that spins forever.
    leaveSession.mockRejectedValue(new Error('offline'));
    renderProvider();

    await userEvent.click(screen.getByRole('button', { name: 'leave' }));

    await waitFor(() => expect(screen.getByTestId('pending')).toHaveTextContent('false'));
  });

  it('refuses to work outside its provider instead of silently doing nothing', () => {
    expect(() => render(<UserProbe />)).toThrow(/CurrentUserProvider/);
  });
});
