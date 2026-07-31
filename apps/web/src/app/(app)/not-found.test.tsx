import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import AppNotFound from './not-found.tsx';

describe('in-app not-found', () => {
  it('renders no <h1>, because the header already rendered one', () => {
    render(<AppNotFound />);

    // AGENTS.md: `<h1>` is the brand's, one per page. This boundary renders INSIDE the
    // `(app)` layout, whose header carries the mark — a second one here would give the
    // page two top-level headings and put "Călător" on screen twice.
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('We could not find that');
  });

  it('names the missing thing, not the missing page', () => {
    render(<AppNotFound />);

    // The visitor is mid-session and got here from `notFound()` on a stay or a booking
    // route. "This page does not exist" would describe the wrong object.
    expect(screen.getByRole('status')).toHaveTextContent(/stay or booking/i);
  });

  it('sends the traveller back to search', () => {
    render(<AppNotFound />);

    expect(screen.getByRole('link', { name: 'Back to search' })).toHaveAttribute('href', '/stays');
  });
});
