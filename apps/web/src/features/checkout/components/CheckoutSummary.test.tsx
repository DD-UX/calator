import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CheckoutSummary } from './CheckoutSummary.tsx';

// WHY: Ensures the summary displays all required booking information correctly.
describe('CheckoutSummary', () => {
  const mockStay = {
    name: 'Cozy Downtown Loft',
    images: ['https://picsum.photos/seed/stay-1/800/600'],
    city: 'Dublin',
    type: 'apartment' as const,
  };

  const mockPriceBreakdown = {
    nights: 3,
    subtotalCents: 45000,
    cleaningFeeCents: 5000,
    taxesCents: 6500,
    totalCents: 56500,
  };

  it('renders the stay name, city, and type', () => {
    render(
      <CheckoutSummary
        stay={mockStay}
        checkIn="2026-08-01"
        checkOut="2026-08-04"
        guests={2}
        priceBreakdown={mockPriceBreakdown}
      />,
    );

    expect(screen.getByText('Cozy Downtown Loft')).toBeInTheDocument();
    expect(screen.getByText(/apartment · Dublin/)).toBeInTheDocument();
  });

  it('renders the date range', () => {
    render(
      <CheckoutSummary
        stay={mockStay}
        checkIn="2026-08-01"
        checkOut="2026-08-04"
        guests={2}
        priceBreakdown={mockPriceBreakdown}
      />,
    );

    expect(screen.getByText(/1 – 4 Aug 2026/)).toBeInTheDocument();
  });

  it('renders the guest count', () => {
    render(
      <CheckoutSummary
        stay={mockStay}
        checkIn="2026-08-01"
        checkOut="2026-08-04"
        guests={2}
        priceBreakdown={mockPriceBreakdown}
      />,
    );

    expect(screen.getByText('2 guests')).toBeInTheDocument();
  });

  it('renders the price breakdown with all line items', () => {
    render(
      <CheckoutSummary
        stay={mockStay}
        checkIn="2026-08-01"
        checkOut="2026-08-04"
        guests={2}
        priceBreakdown={mockPriceBreakdown}
      />,
    );

    expect(screen.getByText('3 nights')).toBeInTheDocument();
    expect(screen.getByText('€450')).toBeInTheDocument();
    expect(screen.getByText('Cleaning fee')).toBeInTheDocument();
    expect(screen.getByText('€50')).toBeInTheDocument();
    expect(screen.getByText('Taxes')).toBeInTheDocument();
    expect(screen.getByText('€65')).toBeInTheDocument();
  });

  it('renders the total as estimated', () => {
    render(
      <CheckoutSummary
        stay={mockStay}
        checkIn="2026-08-01"
        checkOut="2026-08-04"
        guests={2}
        priceBreakdown={mockPriceBreakdown}
      />,
    );

    expect(screen.getByText('Total (estimated)')).toBeInTheDocument();
    expect(screen.getByText('€565')).toBeInTheDocument();
  });

  it('renders the disclaimer about server confirmation', () => {
    render(
      <CheckoutSummary
        stay={mockStay}
        checkIn="2026-08-01"
        checkOut="2026-08-04"
        guests={2}
        priceBreakdown={mockPriceBreakdown}
      />,
    );

    expect(
      screen.getByText('The final total will be confirmed by the server at booking time.'),
    ).toBeInTheDocument();
  });
});
