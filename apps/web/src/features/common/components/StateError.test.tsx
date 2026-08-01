import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '@calator/sdk/errors';

import { ERROR_MESSAGE_BY_STATUS, messageForError, StateError } from './StateError.tsx';

/**
 * Built through the SDK's own factory rather than `new ApiError(...)`, so these tests
 * exercise the exact objects the SDK hands the UI — including the status→code mapping.
 * The message is deliberately server-ish: one assertion below is that it never escapes.
 */
function apiError(status: number) {
  return ApiError.fromUnknownErrorResponse(status, 'raw server prose');
}

describe('messageForError', () => {
  it('says something a person can act on for each status the app can produce', () => {
    // The point of the lookup: 404, 409 and 422 are different problems with different
    // fixes, and one "something went wrong" for all three is the shrug this avoids.
    expect(messageForError(apiError(404))).toBe(ERROR_MESSAGE_BY_STATUS[404]);
    expect(messageForError(apiError(409))).toBe(ERROR_MESSAGE_BY_STATUS[409]);
    expect(messageForError(apiError(401))).toBe(ERROR_MESSAGE_BY_STATUS[401]);
  });

  it('reads status 0 as "we never reached the server", not as a server answer', () => {
    // The SDK wraps a network failure as status 0. Telling someone their request was
    // invalid when their wifi dropped sends them to fix the wrong thing.
    expect(messageForError(apiError(0))).toMatch(/connection/i);
  });

  it('owns 5xx instead of blaming the user', () => {
    expect(messageForError(apiError(503))).toMatch(/on us/i);
  });

  it('falls back for anything that is not an ApiError at all', () => {
    expect(messageForError(new TypeError('undefined is not a function'))).toBe(
      'Something went wrong. Try again.',
    );
    expect(messageForError(null)).toBe('Something went wrong. Try again.');
  });

  it('never surfaces the raw server message', () => {
    // Server prose is for the log, not the screen — it leaks internals and reads as a
    // stack trace to the person who just wanted to book a room.
    expect(messageForError(apiError(409))).not.toContain('raw server prose');
  });
});

describe('StateError', () => {
  it('announces itself as an alert, because this interrupted what was asked for', () => {
    render(<StateError error={apiError(500)} />);

    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('titles itself at h2 by default and drops to where the screen puts it', () => {
    // Defaults shallow so a forgotten `level` repeats a heading level rather than skipping
    // one; `level={4}` is what the reviews section inside a stay passes, being two
    // headings deep already. See `heading-level.constants.ts`.
    const { rerender } = render(<StateError error={apiError(500)} title="It broke" />);

    expect(screen.getByRole('heading', { level: 2, name: 'It broke' })).toBeInTheDocument();

    rerender(<StateError error={apiError(500)} title="It broke" level={4} />);

    expect(screen.getByRole('heading', { level: 4, name: 'It broke' })).toBeInTheDocument();
  });

  it('shows the status-specific sentence rather than a generic one', () => {
    render(<StateError error={apiError(409)} />);

    // Asked through `messageForError` rather than by indexing the map, because that is the
    // claim: the component renders what the lookup decided. Indexing would also hand
    // `getByText` a `string | undefined` and need an assertion to paper over it.
    expect(screen.getByText(messageForError(apiError(409)))).toBeInTheDocument();
  });

  it('offers retry only when the caller can actually retry', () => {
    const { rerender } = render(<StateError error={apiError(500)} />);

    // No handler means the failure is unrecoverable here; a button that does nothing is
    // worse than no button.
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();

    rerender(<StateError error={apiError(500)} onRetry={() => {}} />);

    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('calls back on retry', async () => {
    const onRetry = vi.fn();
    render(<StateError error={apiError(500)} onRetry={onRetry} />);

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(onRetry).toHaveBeenCalledOnce();
  });
});
