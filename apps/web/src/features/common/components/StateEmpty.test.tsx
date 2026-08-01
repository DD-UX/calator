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

  it('titles itself at h2 by default, leaving h1 to the brand', () => {
    render(<StateEmpty title="Nothing saved yet" />);

    // The SHALLOW level is the default on purpose: a forgotten `level` can then only
    // repeat a heading level, never skip one. See `heading-level.constants.ts`.
    expect(
      screen.getByRole('heading', { level: 2, name: 'Nothing saved yet' }),
    ).toBeInTheDocument();
  });

  it('drops to the level the screen puts it at', () => {
    // The same block is the whole page on a 404 and a subsection inside a stay's reviews.
    // A hardcoded tag is right in one place and a broken outline in the other.
    const { rerender } = render(<StateEmpty title="Nothing here" level={3} />);

    expect(screen.getByRole('heading', { level: 3, name: 'Nothing here' })).toBeInTheDocument();

    rerender(<StateEmpty title="Nothing here" level={4} />);

    expect(screen.getByRole('heading', { level: 4, name: 'Nothing here' })).toBeInTheDocument();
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
