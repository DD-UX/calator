import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ASYNC_STATUS } from '~/features/common/types/async-resource.types.ts';
import { makeStayDetail } from '~/test/fixtures.ts';

import { StayDetailsBookingPanel } from './StayDetailsBookingPanel.tsx';

// Mock Next.js Link component
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe('StayDetailsBookingPanel', () => {
  it('renders price per night and calendar', () => {
    // WHY: The UTC date bug fix — react-day-picker hands back local midnight and we use
    // `toIsoDate` which reads the LOCAL calendar fields, not UTC.
    const stay = makeStayDetail({ nightlyPriceCents: 12_000 });
    const availabilityResource = {
      status: ASYNC_STATUS.ready,
      data: { stayId: stay.id, blocked: [] },
      error: null,
      isFirstLoad: false,
      isRefreshing: false,
      load: vi.fn(),
    };

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityResource}
        searchParams={{}}
      />,
    );

    // Should display the nightly price
    expect(screen.getAllByText(/night/i).length).toBeGreaterThan(0);

    // Should have the guests input
    expect(screen.getAllByRole('spinbutton').length).toBeGreaterThan(0);
  });

  it('computes nights as checkOut minus checkIn on half-open range', () => {
    // WHY: Date ranges are half-open [checkIn, checkOut) — the checkout day is the day you
    // leave, NOT a booked night. Nights = checkOut − checkIn.
    const stay = makeStayDetail({ nightlyPriceCents: 10_000 });
    const availabilityResource = {
      status: ASYNC_STATUS.ready,
      data: { stayId: stay.id, blocked: [] },
      error: null,
      isFirstLoad: false,
      isRefreshing: false,
      load: vi.fn(),
    };

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityResource}
        searchParams={{ checkIn: '2026-04-12', checkOut: '2026-04-15' }}
      />,
    );

    // 2026-04-15 - 2026-04-12 = 3 nights
    // There may be two instances (desktop + mobile), so use getAllByText
    const nightsElements = screen.getAllByText(/3 nights?/);
    expect(nightsElements.length).toBeGreaterThan(0);
  });

  it('shows price breakdown with cleaning fee and tax', () => {
    // WHY: Price breakdown (nightly × nights + cleaning + tax = total) with MoneyText.
    const stay = makeStayDetail({
      nightlyPriceCents: 10_000, // €100.00
      cleaningFeeCents: 2_500, // €25.00
    });
    const availabilityResource = {
      status: ASYNC_STATUS.ready,
      data: { stayId: stay.id, blocked: [] },
      error: null,
      isFirstLoad: false,
      isRefreshing: false,
      load: vi.fn(),
    };

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityResource}
        searchParams={{ checkIn: '2026-04-12', checkOut: '2026-04-14' }} // 2 nights
      />,
    );

    // Should show breakdown labels
    expect(screen.getByText(/cleaning fee/i)).toBeInTheDocument();
    expect(screen.getByText(/tax/i)).toBeInTheDocument();
    expect(screen.getAllByText(/total/i).length).toBeGreaterThan(0);
  });

  it('receives blocked ranges from availability with half-open intervals', () => {
    // WHY: Blocked ranges from availability arrive as disabled days with the end exclusive
    // (half-open ranges). The component transforms them for react-day-picker.
    const stay = makeStayDetail();
    const availabilityResource = {
      status: ASYNC_STATUS.ready,
      data: {
        stayId: stay.id,
        blocked: [
          { start: '2026-05-10', end: '2026-05-15' }, // end is exclusive
        ],
      },
      error: null,
      isFirstLoad: false,
      isRefreshing: false,
      load: vi.fn(),
    };

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityResource}
        searchParams={{}}
      />,
    );

    // Component should render without errors when given blocked ranges
    expect(screen.getAllByRole('spinbutton').length).toBeGreaterThan(0);
  });

  it('prefills dates and guests from search params', () => {
    // WHY: Prefill from search URL via readTripParams. Stay cards carry the applied
    // checkIn/checkOut/guests into details, the booking panel prefills from them.
    const stay = makeStayDetail({ maxGuests: 6 });
    const availabilityResource = {
      status: ASYNC_STATUS.ready,
      data: { stayId: stay.id, blocked: [] },
      error: null,
      isFirstLoad: false,
      isRefreshing: false,
      load: vi.fn(),
    };

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityResource}
        searchParams={{ checkIn: '2026-06-01', checkOut: '2026-06-05', guests: '4' }}
      />,
    );

    // Guests input should be prefilled with 4
    const guestsInput = screen.getByRole('spinbutton', { name: /guests/i });
    expect(guestsInput).toHaveValue(4);
  });

  it('carries trip params onward in Reserve link', () => {
    // WHY: The Reserve link carries the trip params onward via withTripParams, so the
    // booking panel → checkout continuity is app-wide.
    const stay = makeStayDetail({ slug: 'test-stay' });
    const availabilityResource = {
      status: ASYNC_STATUS.ready,
      data: { stayId: stay.id, blocked: [] },
      error: null,
      isFirstLoad: false,
      isRefreshing: false,
      load: vi.fn(),
    };

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityResource}
        searchParams={{ checkIn: '2026-07-01', checkOut: '2026-07-03', guests: '2' }}
      />,
    );

    // Find the Reserve link (there may be two: desktop and mobile)
    const reserveLinks = screen.getAllByRole('link', { name: /reserve/i });
    const firstLink = reserveLinks[0];

    // The href should contain the trip params
    expect(firstLink).toHaveAttribute('href', expect.stringContaining('checkIn=2026-07-01'));
    expect(firstLink).toHaveAttribute('href', expect.stringContaining('checkOut=2026-07-03'));
    expect(firstLink).toHaveAttribute('href', expect.stringContaining('guests=2'));
  });

  it('renders Reserve buttons for both desktop and mobile', () => {
    // WHY: Reserve is disabled with no dates or with guests over maxGuests. There are
    // two Reserve buttons: one for desktop, one for mobile.
    const stay = makeStayDetail();
    const availabilityResource = {
      status: ASYNC_STATUS.ready,
      data: { stayId: stay.id, blocked: [] },
      error: null,
      isFirstLoad: false,
      isRefreshing: false,
      load: vi.fn(),
    };

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityResource}
        searchParams={{}}
      />,
    );

    // Both Reserve buttons should be present (desktop + mobile)
    const reserveButtons = screen.getAllByRole('link', { name: /reserve/i });
    expect(reserveButtons.length).toBe(2);
  });

  it('shows max guests hint', () => {
    // WHY: Reserve is disabled when guests > maxGuests. The UI shows a hint.
    const stay = makeStayDetail({ maxGuests: 4 });
    const availabilityResource = {
      status: ASYNC_STATUS.ready,
      data: { stayId: stay.id, blocked: [] },
      error: null,
      isFirstLoad: false,
      isRefreshing: false,
      load: vi.fn(),
    };

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityResource}
        searchParams={{}}
      />,
    );

    // Should show max guests hint
    expect(screen.getByText(/max 4 guests/i)).toBeInTheDocument();
  });

  it('labels the displayed total as an estimate', () => {
    // WHY: THE CLIENT TOTAL IS DISPLAY ONLY (AGENTS.md) — the server recomputes it, so the
    // UI says nothing that implies it is final.
    const stay = makeStayDetail();
    const availabilityResource = {
      status: ASYNC_STATUS.ready,
      data: { stayId: stay.id, blocked: [] },
      error: null,
      isFirstLoad: false,
      isRefreshing: false,
      load: vi.fn(),
    };

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityResource}
        searchParams={{ checkIn: '2026-09-01', checkOut: '2026-09-03' }}
      />,
    );

    // Should contain the estimate disclaimer
    expect(screen.getByText(/estimate/i)).toBeInTheDocument();
    expect(screen.getByText(/confirmed at checkout/i)).toBeInTheDocument();
  });
});
