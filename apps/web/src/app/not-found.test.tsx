import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import NotFound from './not-found.tsx';

describe('root not-found', () => {
  it('carries the brand, because the root layout has no header to carry it', () => {
    render(<NotFound />);

    // The `(app)` group's header owns the mark on every in-app screen. This 404 renders
    // outside that group, so without this heading a mistyped URL lands on an unbranded
    // box — which reads as a dead domain rather than a dead link.
    const brand = screen.getByRole('heading', { level: 1, name: 'Călător' });

    expect(brand).toHaveAttribute('lang', 'ro');
  });

  it('announces itself as a status, not an alert', () => {
    render(<NotFound />);

    // A URL that matches nothing is a RESULT of navigating, not a failure to interrupt
    // over. `StateEmpty` is chosen for exactly this; asserting the role here is what stops
    // a later "make 404s louder" from swapping in `StateError`.
    expect(screen.getByRole('status')).toHaveTextContent('That page does not exist');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('offers a way out rather than a dead end', () => {
    render(<NotFound />);

    // `/stays` and not `/`: a visitor with a session lands on search, and one without is
    // bounced to the gate by the `(app)` layout. One link, both cases, neither stuck.
    expect(screen.getByRole('link', { name: 'Browse stays' })).toHaveAttribute('href', '/stays');
  });
});
