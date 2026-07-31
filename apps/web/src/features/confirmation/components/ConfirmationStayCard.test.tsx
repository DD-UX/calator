import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { makeStay } from '~/test/fixtures.ts';

import { ConfirmationStayCard } from './ConfirmationStayCard.tsx';

describe('ConfirmationStayCard', () => {
  it('displays the stay name', () => {
    // WHY: The card identifies which stay the booking is for. The name is the primary label.
    const stay = makeStay({ name: 'Alfama Tile House' });
    render(<ConfirmationStayCard stay={stay} />);

    expect(screen.getByText('Alfama Tile House')).toBeInTheDocument();
  });

  it('displays the city and country', () => {
    // WHY: Location context — two stays might share a name, but city + country disambiguates.
    const stay = makeStay({ city: 'Lisbon', country: 'Portugal' });
    render(<ConfirmationStayCard stay={stay} />);

    expect(screen.getByText(/Lisbon, Portugal/)).toBeInTheDocument();
  });

  it('shows the first image from the stay', () => {
    // WHY: The visual thumbnail helps confirm this is the right stay. The first image is
    // the hero, always.
    const stay = makeStay({
      images: ['https://example.com/alfama.jpg', 'https://example.com/other.jpg'],
    });
    const { container } = render(<ConfirmationStayCard stay={stay} />);

    const img = container.querySelector('img');
    expect(img).toBeTruthy();
    expect(img?.getAttribute('src')).toContain('alfama.jpg');
  });

  it('falls back to a placeholder if the stay has no images', () => {
    // WHY: An empty image list would crash `images[0]`. The fallback must exist and be
    // tested, because edge cases are what breaks first.
    const stay = makeStay({ images: [] });
    const { container } = render(<ConfirmationStayCard stay={stay} />);

    const img = container.querySelector('img');
    expect(img).toBeTruthy();
    expect(img?.getAttribute('src')).toContain('picsum');
  });
});
