import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { makeStayDetail } from '~/test/fixtures.ts';

import { StayDetailsMain } from './StayDetailsMain.tsx';

// WHY: The FavoriteButton has its own tests and requires context; mock it here
// to test the Main component in isolation.
vi.mock('~/features/common/components/FavoriteButton.tsx', () => ({
  FavoriteButton: () => <button type="button">heart</button>,
}));

describe('StayDetailsMain', () => {
  it('renders the stay name as h2', () => {
    // WHY: The app header owns the single h1 (the brand). Pages start at h2 for the entity.
    const stay = makeStayDetail({ name: 'Alfama Tile House' });
    render(<StayDetailsMain stay={stay} />);

    const heading = screen.getByRole('heading', { level: 2, name: 'Alfama Tile House' });
    expect(heading).toBeInTheDocument();
  });

  it('displays location and type', () => {
    // WHY: Location and type are essential stay metadata shown in the header.
    const stay = makeStayDetail({ city: 'Lisbon', country: 'Portugal', type: 'apartment' });
    render(<StayDetailsMain stay={stay} />);

    expect(screen.getByText(/Lisbon, Portugal/)).toBeInTheDocument();
    expect(screen.getByText(/Apartment/)).toBeInTheDocument();
  });

  it('shows average rating with decimal and label', () => {
    // WHY: avgRating is an aggregate (decimal), labeled as such to distinguish
    // from individual integer ratings (AGENTS.md domain rule).
    const stay = makeStayDetail({ avgRating: 4.3, reviewCount: 14 });
    render(<StayDetailsMain stay={stay} />);

    expect(screen.getByText(/4\.3 avg · 14 reviews/)).toBeInTheDocument();
  });

  it('uses singular "review" for count of 1', () => {
    // WHY: Grammar correctness matters for UX.
    const stay = makeStayDetail({ reviewCount: 1 });
    render(<StayDetailsMain stay={stay} />);

    expect(screen.getByText(/1 review$/)).toBeInTheDocument();
  });

  it('hides rating section when no reviews exist', () => {
    // WHY: A rating of 0 with 0 reviews is not meaningful to display.
    const stay = makeStayDetail({ reviewCount: 0 });
    render(<StayDetailsMain stay={stay} />);

    expect(screen.queryByText(/avg/)).not.toBeInTheDocument();
  });

  it('renders amenities as chips', () => {
    // WHY: Amenities are a key stay feature and should be prominently displayed.
    const stay = makeStayDetail({ amenities: ['wifi', 'kitchen', 'parking'] });
    render(<StayDetailsMain stay={stay} />);

    expect(screen.getByText('wifi')).toBeInTheDocument();
    expect(screen.getByText('kitchen')).toBeInTheDocument();
    expect(screen.getByText('parking')).toBeInTheDocument();
  });

  it('shows summary highlights when present', () => {
    // WHY: The AI-generated summary is an optional enhancement; when present,
    // it provides valuable guest insights.
    const stay = makeStayDetail({
      summary: {
        stayId: 'stay_test',
        summary: 'A charming stay.',
        highlights: ['Great location', 'Clean'],
        vibeTags: ['Cozy'],
      },
    });
    render(<StayDetailsMain stay={stay} />);

    expect(screen.getByText('A charming stay.')).toBeInTheDocument();
    expect(screen.getByText('Great location')).toBeInTheDocument();
    expect(screen.getByText('Clean')).toBeInTheDocument();
    expect(screen.getByText('Cozy')).toBeInTheDocument();
  });

  it('renders without summary when summary is null', () => {
    // WHY: Summary is optional; the component must handle its absence gracefully.
    const stay = makeStayDetail({ summary: null });
    render(<StayDetailsMain stay={stay} />);

    expect(screen.queryByText('Guest highlights')).not.toBeInTheDocument();
  });
});
