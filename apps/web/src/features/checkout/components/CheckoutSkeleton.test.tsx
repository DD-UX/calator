import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CheckoutSkeleton } from './CheckoutSkeleton.tsx';

/**
 * A skeleton has no copy and no behaviour, so the only thing worth asserting is the one
 * thing it can get wrong: drifting from the shape it stands in for. These tests pin the
 * measurements that cause a visible jump when the stay resolves — the outer container and
 * the two-column split — because those are invisible in review and obvious to a user.
 */
describe('CheckoutSkeleton', () => {
  it('uses the same outer container as the loaded checkout form', () => {
    const { container } = render(<CheckoutSkeleton />);

    // `CheckoutContent` renders `<form className="container mx-auto px-4 py-8">`. If these
    // two ever disagree the page snaps sideways the moment the fetch settles.
    expect(container.firstElementChild).toHaveClass('container', 'mx-auto', 'px-4', 'py-8');
  });

  it('splits into the same two columns from the lg breakpoint', () => {
    const { container } = render(<CheckoutSkeleton />);

    expect(container.querySelector('.lg\\:flex-row')).toBeInTheDocument();
    expect(container.querySelector('.lg\\:flex-1')).toBeInTheDocument();
    expect(container.querySelector('.lg\\:w-96')).toBeInTheDocument();
  });

  it('animates without a delay gate', () => {
    const { container } = render(<CheckoutSkeleton />);

    // First-load skeletons are the anti-SHIFT tool and must paint immediately; the
    // ~120ms `useDelayedFlag` gate is the anti-STROBE tool and belongs to mutations only
    // (AGENTS.md). Placeholders present on the first frame is the assertion.
    expect(container.querySelectorAll('.animate-pulse').length).toBeGreaterThan(0);
  });
});
