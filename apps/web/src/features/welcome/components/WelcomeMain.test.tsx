import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CurrentUserContextType } from '~/features/common/context/CurrentUser.context.tsx';
import { makeUser } from '~/test/fixtures.ts';

import { WelcomeMain } from './WelcomeMain.tsx';

const mockPush = vi.fn();
const enter = vi.fn();
const toastError = vi.fn();
let current: Pick<CurrentUserContextType, 'user' | 'isLoading' | 'isPending'>;

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock('~/features/common/context/CurrentUser.context.tsx', () => ({
  useCurrentUser: () => ({ ...current, enter, leave: vi.fn() }),
}));

vi.mock('~/features/common/context/Theme.context.tsx', () => ({
  useTheme: () => ({ theme: 'classic', setTheme: vi.fn() }),
}));

vi.mock('@calator/ui/components/Toast', () => ({
  toast: {
    error: (msg: string) => toastError(msg),
    success: vi.fn(),
    info: vi.fn(),
  },
}));

beforeEach(() => {
  mockPush.mockClear();
  enter.mockClear().mockResolvedValue(makeUser());
  toastError.mockClear();
  current = { user: makeUser(), isLoading: false, isPending: false };
});

describe('WelcomeMain', () => {
  it('renders the brand heading with the Romanian lang attribute', () => {
    render(<WelcomeMain />);

    const heading = screen.getByRole('heading', { level: 1, name: 'Călător' });
    // The lang attribute is load-bearing: without it a screen reader pronounces the ă as English.
    expect(heading).toHaveAttribute('lang', 'ro');
  });

  it('frames the simulation honestly instead of claiming it is real auth', () => {
    render(<WelcomeMain />);

    // No scope creep: mocks are framed as mocks, and this sentence is what does it.
    expect(screen.getByText('Demo account · no sign-in required')).toBeInTheDocument();
  });

  it('shows a structural twin skeleton while fetching the user, so nothing shifts when it lands', () => {
    current = { user: null, isLoading: true, isPending: false };
    const { container } = render(<WelcomeMain />);

    // Skeletons are the anti-shift tool: the exact size of the avatar + name block.
    const skeletons = container.querySelectorAll('[aria-hidden="true"]');
    // Two skeletons: the avatar (size-16 rounded-full) and the name (h-5 w-32).
    expect(skeletons.length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByRole('button', { name: /continue as/i })).toBeInTheDocument();
  });

  it("displays Maya's name and avatar once loaded", () => {
    render(<WelcomeMain />);

    expect(screen.getByText('Maya Santos')).toBeInTheDocument();
    // The avatar is `alt=""` because it is decorative; the name next to it carries the identity.
    // ImageWithFallback initially hides the img until onLoad fires, so we check for the element
    // with the correct src rather than checking for role="img" (which would be the fallback gradient).
    const avatar = document.querySelector('img[src="https://example.com/maya.jpg"]');
    expect(avatar).toBeInTheDocument();
  });

  it('calls enter through the context and navigates to /stays on success', async () => {
    render(<WelcomeMain />);

    await userEvent.click(screen.getByRole('button', { name: /continue as maya santos/i }));

    await waitFor(() => {
      // Identity is never written client-side — `enter()` posts to the API.
      expect(enter).toHaveBeenCalledOnce();
      expect(mockPush).toHaveBeenCalledWith('/stays');
    });
  });

  it('shows the CTA as busy while enter is in flight', async () => {
    current = { user: makeUser(), isLoading: false, isPending: true };
    render(<WelcomeMain />);

    // Every mutation has a designed pending state — a button that looks idle mid-request
    // invites the second click.
    expect(screen.getByRole('button', { name: /continue as/i })).toBeDisabled();
  });

  it('shows an error toast if enter fails and leaves the user on the gate', async () => {
    enter.mockRejectedValueOnce(new Error('API failure'));
    render(<WelcomeMain />);

    await userEvent.click(screen.getByRole('button', { name: /continue as/i }));

    await waitFor(() => {
      // A gate that silently does nothing on click is worse than one that says it failed.
      expect(toastError).toHaveBeenCalledWith('Could not enter the demo. Please try again.');
      // The router was never called — the visitor stays on the gate to retry.
      expect(mockPush).not.toHaveBeenCalled();
    });
  });

  it('renders the theme toggle in the top-right corner', () => {
    const { container } = render(<WelcomeMain />);

    // The toggle is positioned absolutely top-8 right-8.
    const toggleContainer = container.querySelector('.absolute.top-8.right-8');
    expect(toggleContainer).toBeInTheDocument();
  });
});
