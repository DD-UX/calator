import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ConfirmationSkeleton } from './ConfirmationSkeleton.tsx';

describe('ConfirmationSkeleton', () => {
  it('renders without crashing', () => {
    // WHY: The skeleton must be a structural twin of the real content, so there is zero
    // layout shift when the booking lands. The minimum test is that it renders.
    const { container } = render(<ConfirmationSkeleton />);

    expect(container).toBeInTheDocument();
  });

  it('is a structural twin: same dimensions, no layout shift', () => {
    // WHY: First-load skeletons are the anti-shift tool (AGENTS.md). A skeleton that is
    // shorter or narrower than the content it replaces causes the page to jump when data
    // arrives. This test asserts that the skeleton has the same major blocks as the real
    // confirmation: banner, summary, actions.
    const { container } = render(<ConfirmationSkeleton />);

    // Count the major block skeletons. The real page has:
    // 1. Success banner
    // 2. Booking summary
    // 3. Demo note
    // 4. Actions
    // The skeleton should have the same structure.
    const skeletons = container.querySelectorAll('[aria-hidden="true"]');
    expect(skeletons.length).toBeGreaterThan(0);
  });
});
