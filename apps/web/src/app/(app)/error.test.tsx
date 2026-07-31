import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { API_ERROR_CODE } from '@calator/schemas/api';
import { ApiError } from '@calator/sdk/errors';

import AppError from './error.tsx';

describe('in-app error boundary', () => {
  it('interrupts, because a screen the traveller asked for did not arrive', async () => {
    render(<AppError error={new Error('boom')} reset={vi.fn()} />);

    // `alert`, not `status`: unlike a 404, this DID break something the visitor asked
    // for, and a screen-reader user watching a spinner has to be told.
    expect(screen.getByRole('alert')).toHaveTextContent('This page hit a problem');
  });

  it('retries in place instead of reloading the document', async () => {
    const user = userEvent.setup();
    const reset = vi.fn();

    render(<AppError error={new Error('boom')} reset={reset} />);
    await user.click(screen.getByRole('button', { name: /try again/i }));

    // `reset` re-renders the segment, keeping the header, the theme and the scroll
    // position. A `window.location.reload()` here would throw all three away.
    expect(reset).toHaveBeenCalledOnce();
  });

  it('reads the SDK error rather than shrugging at it', () => {
    render(
      <AppError
        error={new ApiError(409, API_ERROR_CODE.conflict, 'Dates unavailable')}
        reset={vi.fn()}
      />,
    );

    // `StateError` is not decoration here: a typed `ApiError` that bubbles this far still
    // gets the sentence a person can act on, not "something went wrong".
    expect(screen.getByText(/those dates were just taken/i)).toBeInTheDocument();
  });

  it('shows the digest when there is one', () => {
    const error = Object.assign(new Error('boom'), { digest: 'a1b2c3d4' });

    render(<AppError error={error} reset={vi.fn()} />);

    // In production this hash is the ONLY thing connecting what the visitor saw to a line
    // in the server log — the stack is stripped before it reaches the browser.
    expect(screen.getByText('Reference: a1b2c3d4')).toBeInTheDocument();
  });

  it('renders no reference line when the digest is absent', () => {
    render(<AppError error={new Error('boom')} reset={vi.fn()} />);

    // Development has no digest, and an empty "Reference:" label is worse than none —
    // it invites someone to quote a blank.
    expect(screen.queryByText(/^Reference:/)).not.toBeInTheDocument();
  });
});
