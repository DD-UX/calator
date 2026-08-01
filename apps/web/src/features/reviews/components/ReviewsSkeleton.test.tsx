import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ReviewsSkeleton } from './ReviewsSkeleton.tsx';

describe('ReviewsSkeleton', () => {
  it('says one useful sentence and hides the grey blocks from the screen reader', () => {
    // A dozen decorative placeholders announced one by one is noise. The only thing worth
    // saying is that something is on its way.
    const { container } = render(<ReviewsSkeleton />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading your reviews.');
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it('promises three rows by default rather than filling the viewport', () => {
    // These are one person's own records. Eight placeholders promise a list most users do
    // not have, and the page then SHRINKS when the truth arrives — a layout shift caused
    // by the very thing meant to prevent one.
    const { container } = render(<ReviewsSkeleton />);

    expect(container.querySelectorAll('.size-14')).toHaveLength(3);
  });

  it('sizes its thumbnail like the real stay line, so nothing moves on arrival', () => {
    // `ReviewsStayLine` renders a `size-14` thumbnail. If these two drift, every tab jumps
    // on first load and no other test would notice.
    const { container } = render(<ReviewsSkeleton rows={1} />);

    expect(container.querySelectorAll('.size-14')).toHaveLength(1);
  });
});
