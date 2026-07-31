import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { StateEmpty } from './StateEmpty.tsx';

describe('StateEmpty', () => {
  it('announces itself as a status, because "no results" is a result', () => {
    render(<StateEmpty title="No stays match those filters" />);

    // `status` and not `alert`: a screen-reader user who just submitted a search needs to
    // be told the outcome, but nothing went wrong, so nothing should interrupt.
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('titles itself at h2, leaving h1 to the brand', () => {
    render(<StateEmpty title="Nothing saved yet" />);

    expect(
      screen.getByRole('heading', { level: 2, name: 'Nothing saved yet' }),
    ).toBeInTheDocument();
  });

  it('renders the way out when one is given', () => {
    render(
      <StateEmpty title="Nothing saved yet" action={<button type="button">Browse stays</button>} />,
    );

    // The `action` is what separates an empty state from a dead end the user has to back
    // out of — it is the suggested fix, not decoration.
    expect(screen.getByRole('button', { name: 'Browse stays' })).toBeInTheDocument();
  });

  it('omits the description and action entirely rather than rendering empty boxes', () => {
    render(<StateEmpty title="Nothing here" />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('status').textContent).toBe('Nothing here');
  });
});
