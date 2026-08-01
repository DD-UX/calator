import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { BookingWithStayModel } from '@calator/schemas/booking';
import { BOOKING_STATUS } from '@calator/schemas/constants';

import { ConfirmationTicket } from './ConfirmationTicket.tsx';

const MOCK_BOOKING: BookingWithStayModel = {
  id: 'bkg_test',
  confirmationCode: 'CAL-ABC123',
  userId: 'usr_test',
  stayId: 'stay_test',
  checkIn: '2026-08-15',
  checkOut: '2026-08-18',
  guests: 2,
  guestName: 'Test Guest',
  guestEmail: 'test@example.com',
  subtotalCents: 45000,
  cleaningFeeCents: 5000,
  taxesCents: 4500,
  totalCents: 54500,
  status: BOOKING_STATUS.confirmed,
  createdAt: '2026-08-01T10:00:00.000Z',
  stay: {
    id: 'stay_test',
    slug: 'test-stay',
    name: 'Test Stay',
    city: 'Test City',
    country: 'Test Country',
    lat: 0,
    lng: 0,
    type: 'hotel',
    description: 'A test stay',
    nightlyPriceCents: 15000,
    cleaningFeeCents: 5000,
    maxGuests: 4,
    amenities: ['WiFi', 'Kitchen'],
    images: ['https://picsum.photos/seed/test/400/300'],
    currency: 'EUR',
    avgRating: 4.5,
    reviewCount: 10,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
};

describe('ConfirmationTicket', () => {
  it('renders the confirmation code', () => {
    render(<ConfirmationTicket booking={MOCK_BOOKING} guestName="Test Guest" />);

    expect(screen.getByText('CAL-ABC123')).toBeInTheDocument();
  });

  it('renders check-in and check-out dates', () => {
    render(<ConfirmationTicket booking={MOCK_BOOKING} guestName="Test Guest" />);

    // Dates are formatted as "15 August 2026" and "18 August 2026"
    expect(screen.getByText(/15 August 2026/)).toBeInTheDocument();
    expect(screen.getByText(/18 August 2026/)).toBeInTheDocument();
  });

  it('renders the stay name and location', () => {
    render(<ConfirmationTicket booking={MOCK_BOOKING} guestName="Test Guest" />);

    expect(screen.getByText('Test Stay')).toBeInTheDocument();
    expect(screen.getByText('Test City, Test Country')).toBeInTheDocument();
  });

  it('renders the itemized price breakdown', () => {
    render(<ConfirmationTicket booking={MOCK_BOOKING} guestName="Test Guest" />);

    // 3 nights shown
    expect(screen.getByText(/3 nights/)).toBeInTheDocument();

    // All price components visible
    expect(screen.getByText('Cleaning fee')).toBeInTheDocument();
    expect(screen.getByText('Taxes')).toBeInTheDocument();
    expect(screen.getByText('Total charged')).toBeInTheDocument();
  });

  it('renders the guest name', () => {
    render(<ConfirmationTicket booking={MOCK_BOOKING} guestName="Maya Santos" />);

    expect(screen.getByText('Maya Santos')).toBeInTheDocument();
  });

  it('renders the print button', () => {
    render(<ConfirmationTicket booking={MOCK_BOOKING} guestName="Test Guest" />);

    expect(screen.getByRole('button', { name: /print ticket/i })).toBeInTheDocument();
  });

  it('calls window.print when print button is clicked', async () => {
    const user = userEvent.setup();
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    render(<ConfirmationTicket booking={MOCK_BOOKING} guestName="Test Guest" />);

    const printButton = screen.getByRole('button', { name: /print ticket/i });
    await user.click(printButton);

    expect(printSpy).toHaveBeenCalledOnce();

    printSpy.mockRestore();
  });

  it('copies confirmation code to clipboard when copy button is clicked', async () => {
    const user = userEvent.setup();
    const writeTextSpy = vi.fn().mockResolvedValue(undefined);

    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: writeTextSpy,
      },
      writable: true,
      configurable: true,
    });

    render(<ConfirmationTicket booking={MOCK_BOOKING} guestName="Test Guest" />);

    const copyButton = screen.getByRole('button', { name: /copy confirmation code/i });
    await user.click(copyButton);

    expect(writeTextSpy).toHaveBeenCalledWith('CAL-ABC123');
  });

  it('links the stay name, which is the only anchor that survives onto paper', () => {
    // The CTAs are `.no-print`, so if the stay's name were plain text the print
    // stylesheet's "print each link's destination" rule would have nothing to act on and
    // the paper would name a place with no way to reach it.
    render(<ConfirmationTicket booking={MOCK_BOOKING} guestName="Test Guest" />);

    expect(screen.getByRole('link', { name: 'Test Stay' })).toHaveAttribute(
      'href',
      '/stays/test-stay',
    );
  });

  it('shows "night" singular for one night stay', () => {
    const oneNightBooking = {
      ...MOCK_BOOKING,
      checkIn: '2026-08-15',
      checkOut: '2026-08-16',
    };

    render(<ConfirmationTicket booking={oneNightBooking} guestName="Test Guest" />);

    expect(screen.getByText(/1 night/)).toBeInTheDocument();
    expect(screen.queryByText(/1 nights/)).not.toBeInTheDocument();
  });
});
