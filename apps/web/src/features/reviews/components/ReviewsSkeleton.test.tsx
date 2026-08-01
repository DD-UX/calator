import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ReviewsSkeleton } from './ReviewsSkeleton.tsx';
import { REVIEWS_STAY_LINE_THUMBNAIL } from './ReviewsStayLine.tsx';

/**
 * Selector built FROM the shared constant rather than spelled out, which is the whole
 * point of these two assertions. Written as a literal, the test restates the size instead
 * of checking it: resizing the thumbnail turned a silent layout shift into a red test
 * about a number, and the fix was to edit the number in a second place — proving nothing
 * about whether the skeleton and the real line still agree. Derived, the test survives
 * every resize and fails only when they actually diverge.
 */
const THUMBNAIL_SELECTOR = `.${REVIEWS_STAY_LINE_THUMBNAIL.split(' ').join('.')}`;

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

    expect(container.querySelectorAll(THUMBNAIL_SELECTOR)).toHaveLength(3);
  });

  it('sizes its thumbnail like the real stay line, so nothing moves on arrival', () => {
    // If these two drift, every tab jumps on first load and no other test would notice.
    const { container } = render(<ReviewsSkeleton rows={1} />);

    expect(container.querySelectorAll(THUMBNAIL_SELECTOR)).toHaveLength(1);
  });
});
