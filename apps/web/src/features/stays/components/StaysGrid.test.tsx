import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { makeStay } from '~/test/fixtures.ts';

import { StaysGrid } from './StaysGrid.tsx';

vi.mock('~/features/common/components/StayCard.tsx', () => ({
  StayCard: ({ stay }: { stay: { id: string } }) => <div data-testid={`card-${stay.id}`} />,
  StayCardSkeleton: () => <div data-testid="card-skeleton" />,
}));

describe('StaysGrid', () => {
  it('renders a card for each stay', () => {
    // Why this matters: the grid is the presentation layer over the API payload.
    const stays = [makeStay({ id: 'a' }), makeStay({ id: 'b' }), makeStay({ id: 'c' })];
    const { getByTestId } = render(<StaysGrid stays={stays} />);

    expect(getByTestId('card-a')).toBeInTheDocument();
    expect(getByTestId('card-b')).toBeInTheDocument();
    expect(getByTestId('card-c')).toBeInTheDocument();
  });

  it('renders nothing when the list is empty', () => {
    // Why this matters: an empty grid is what the StateEmpty sits below.
    const { container } = render(<StaysGrid stays={[]} />);

    expect(container.querySelector('[data-testid^="card-"]')).toBeNull();
  });
});
