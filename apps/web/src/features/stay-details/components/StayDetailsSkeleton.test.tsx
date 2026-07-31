import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { StayDetailsSkeleton } from './StayDetailsSkeleton.tsx';

describe('StayDetailsSkeleton', () => {
  it('renders a structural twin of the loaded content', () => {
    // WHY: It is a structural twin — same dimensions and grid as the loaded content, so
    // nothing shifts when data lands (AGENTS.md: zero layout shift). NOT behind
    // useDelayedFlag — structural placeholders are the anti-shift tool.
    const { container } = render(<StayDetailsSkeleton />);

    // Should render the same top-level structure as the real content
    // Gallery skeleton: grid with multiple skeleton blocks
    const skeletons = container.querySelectorAll('[class*="animate-pulse"]');
    expect(skeletons.length).toBeGreaterThan(0);

    // Main layout: two-column grid on large screens
    const gridContainer = container.querySelector('.lg\\:grid-cols-3');
    expect(gridContainer).toBeInTheDocument();

    // Left column (main content area): 2 columns on large screens
    const mainColumn = container.querySelector('.lg\\:col-span-2');
    expect(mainColumn).toBeInTheDocument();

    // Right column (booking panel): 1 column on large screens
    const bookingColumn = container.querySelector('.lg\\:col-span-1');
    expect(bookingColumn).toBeInTheDocument();
  });

  it('matches the gallery grid structure', () => {
    // WHY: The gallery is a distinctive visual element with a specific grid layout.
    // The skeleton should mirror it.
    const { container } = render(<StayDetailsSkeleton />);

    // Gallery uses a 1-column grid on mobile, 4 columns on desktop
    const galleryGrid = container.querySelector('.md\\:grid-cols-4');
    expect(galleryGrid).toBeInTheDocument();

    // Featured image spans 2 columns and 2 rows on desktop
    const featuredBlock = container.querySelector('.md\\:col-span-2.md\\:row-span-2');
    expect(featuredBlock).toBeInTheDocument();
  });

  it('includes skeleton blocks for all major sections', () => {
    // WHY: Each section of the real content (header, description, amenities, reviews,
    // booking panel) should have a corresponding skeleton to maintain the same visual
    // structure.
    const { container } = render(<StayDetailsSkeleton />);

    // Count skeleton blocks — there should be many representing different sections
    const skeletons = container.querySelectorAll('[class*="animate-pulse"]');

    // Header (title, location, rating)
    // Description
    // Amenities
    // Reviews (title + review blocks)
    // Booking panel (price, calendar, inputs, button)
    // Gallery blocks
    // Expect at least 15 skeleton blocks total across all sections
    expect(skeletons.length).toBeGreaterThanOrEqual(15);
  });

  it('uses aspect ratios for images to prevent shift', () => {
    // WHY: Image skeletons should use aspect-ratio to reserve the exact space the real
    // images will occupy, preventing layout shift.
    const { container } = render(<StayDetailsSkeleton />);

    // Gallery images use aspect-[4/3]
    const imageSkeletons = container.querySelectorAll('[class*="aspect-"]');
    expect(imageSkeletons.length).toBeGreaterThan(0);
  });

  it('renders without delays or transitions', () => {
    // WHY: NOT behind useDelayedFlag — structural placeholders are the anti-shift tool,
    // the flag is the anti-strobe tool for spinners. The skeleton should appear
    // immediately on first load.
    const startTime = Date.now();
    render(<StayDetailsSkeleton />);
    const endTime = Date.now();

    // Should render synchronously (< 50ms even in slow test environments)
    expect(endTime - startTime).toBeLessThan(50);
  });
});
