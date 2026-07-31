import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { StaysGrid } from './StaysGrid.tsx';
import { StaysGridSkeleton } from './StaysGridSkeleton.tsx';

vi.mock('~/features/common/components/StayCard.tsx', () => ({
  StayCard: ({ stay }: { stay: { id: string } }) => <div data-testid={`card-${stay.id}`} />,
  StayCardSkeleton: () => <div data-testid="card-skeleton" />,
}));

describe('StaysGridSkeleton', () => {
  it('renders the requested number of skeleton cards', () => {
    // Why this matters: the skeleton count should match the expected page size.
    const { getAllByTestId } = render(<StaysGridSkeleton count={6} />);

    expect(getAllByTestId('card-skeleton')).toHaveLength(6);
  });

  it('defaults to 12 cards when count is not provided', () => {
    // Why this matters: 12 is PAGE_SIZE_DEFAULT.
    const { getAllByTestId } = render(<StaysGridSkeleton />);

    expect(getAllByTestId('card-skeleton')).toHaveLength(12);
  });

  it('shares the same grid classes as StaysGrid so layout dimensions match', () => {
    // Why this matters: if the skeletons render in a different grid, the real cards will
    // shift the layout on arrival. The test is shallow (class string match), but it is
    // enough to catch "I changed the grid and forgot the skeleton".
    const { container: realContainer } = render(<StaysGrid stays={[]} />);
    const { container: skeletonContainer } = render(<StaysGridSkeleton />);

    const realGrid = realContainer.firstChild as HTMLElement;
    const skeletonGrid = skeletonContainer.firstChild as HTMLElement;

    expect(realGrid.className).toBe(skeletonGrid.className);
  });
});
