import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { BookingWithStayModel } from '@calator/schemas/booking';
import { ApiError } from '@calator/sdk/errors';

import { makeStay } from '~/test/fixtures.ts';

import { ConfirmationContent } from './ConfirmationContent.tsx';

// Mock Next.js navigation
vi.mock('next/navigation', () => ({
  notFound: vi.fn(),
}));

// Mock SDK functions
vi.mock('@calator/sdk/bookings', () => ({
  getBooking: vi.fn(),
}));

const mockBookings = vi.mocked(await import('@calator/sdk/bookings'));

// Mock child components to test orchestration in isolation
vi.mock('./ConfirmationDetails.tsx', () => ({
  ConfirmationDetails: () => <div data-testid="details">Confirmation details</div>,
}));
vi.mock('./ConfirmationSkeleton.tsx', () => ({
  ConfirmationSkeleton: () => <div data-testid="skeleton">Loading...</div>,
}));

const mockBooking: BookingWithStayModel = {
  id: 'bk_123',
  confirmationCode: 'CAL-ABC123',
  userId: 'usr_maya',
  stayId: 'stay_alfama',
  checkIn: '2026-08-01',
  checkOut: '2026-08-05',
  guests: 2,
  guestName: 'Maya Santos',
  guestEmail: 'maya@example.com',
  subtotalCents: 48_000,
  cleaningFeeCents: 3_500,
  taxesCents: 4_635,
  totalCents: 56_135,
  status: 'confirmed',
  createdAt: '2026-07-30T10:00:00.000Z',
  stay: makeStay(),
};

describe('ConfirmationContent', () => {
  it('shows skeleton on first load', () => {
    // WHY: First-load skeletons are mandatory loading states (AGENTS.md).
    // The component should show a structural twin while data is being fetched.
    mockBookings.getBooking.mockReturnValue(new Promise(() => {})); // Never resolves

    render(<ConfirmationContent code="CAL-ABC123" />);

    expect(screen.getByTestId('skeleton')).toBeInTheDocument();
  });

  it('shows the confirmation details when the booking loads successfully', async () => {
    // WHY: The happy path must render the confirmation details, not a fallback.
    mockBookings.getBooking.mockResolvedValue(mockBooking);

    render(<ConfirmationContent code="CAL-ABC123" />);

    expect(await screen.findByTestId('details')).toBeInTheDocument();
  });

  it('shows error state for non-404 failures', async () => {
    // WHY: Network errors and 500s should show a retry-able error state, not notFound.
    const error = ApiError.fromUnknownErrorResponse(500, 'Server error');
    mockBookings.getBooking.mockRejectedValue(error);

    render(<ConfirmationContent code="CAL-ABC123" />);

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });

  it('calls notFound() for a 404 rather than showing a generic error', async () => {
    // WHY: A booking that does not exist is a missing page, not a broken one. Next's
    // not-found UI is the correct response, not a retry-able error.
    const { notFound } = await import('next/navigation');
    const error = ApiError.fromUnknownErrorResponse(404, 'Not found');
    mockBookings.getBooking.mockRejectedValue(error);

    render(<ConfirmationContent code="CAL-999999" />);

    // Wait for the effect to run
    await screen.findByRole('alert');

    expect(notFound).toHaveBeenCalled();
  });
});
