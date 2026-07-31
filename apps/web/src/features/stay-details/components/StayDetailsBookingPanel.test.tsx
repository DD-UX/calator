import { render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { todayIso } from '@calator/schemas/date-range';
import { computeBookingPrice } from '@calator/schemas/money';

import { ASYNC_STATUS } from '~/features/common/types/async-resource.types.ts';
import { makeStayDetail } from '~/test/fixtures.ts';

import { StayDetailsBookingPanel } from './StayDetailsBookingPanel.tsx';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

function availabilityOf(stayId: string, blocked: { start: string; end: string }[] = []) {
  return {
    status: ASYNC_STATUS.ready,
    data: { stayId, blocked },
    error: null,
    isFirstLoad: false,
    isRefreshing: false,
    load: vi.fn(),
  };
}

describe('StayDetailsBookingPanel', () => {
  it('offers the fields and the nightly price', () => {
    const stay = makeStayDetail({ nightlyPriceCents: 12_000 });

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityOf(stay.id)}
        searchParams={{}}
      />,
    );

    expect(screen.getAllByText(/night/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('spinbutton', { name: /guests/i })).toBeInTheDocument();
  });

  it('offers a phone a live way to choose dates, not a dead Reserve', () => {
    // REGRESSION, and the worst one this app had: the calendar lived inside a
    // `hidden lg:block` panel, so below 1024px there was no date control anywhere on the
    // page — and the bottom bar's Reserve is disabled without dates. The golden path was
    // literally unreachable on a phone. The bar now leads with the action that is
    // actually available.
    const stay = makeStayDetail();

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityOf(stay.id)}
        searchParams={{}}
      />,
    );

    const choose = screen.getByRole('button', { name: /choose dates/i });
    expect(choose).toBeEnabled();
  });

  it('opens the same fields in a sheet when the phone asks for dates', async () => {
    const stay = makeStayDetail();

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityOf(stay.id)}
        searchParams={{}}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: /choose dates/i }));

    // Asserted INSIDE the dialog, not by counting grids on the page: Radix marks the rest
    // of the document `aria-hidden` while a modal is open, so a page-wide query answers
    // with one grid either way — it is simply a different one.
    const sheet = screen.getByRole('dialog');
    expect(within(sheet).getByRole('grid')).toBeInTheDocument();
    expect(within(sheet).getByRole('spinbutton', { name: /guests/i })).toBeInTheDocument();
  });

  it('shows Reserve on the bar only once there is something to reserve', () => {
    // Why this matters: with dates in hand the bar has two jobs — let you change them and
    // let you go — so both appear, and the date trigger shrinks to make room. Without
    // dates the bar carries only the desktop panel's Reserve, which is off-screen anyway.
    //
    // Mounted TWICE rather than rerendered: the trip is `useState` seeded from the URL,
    // and React does not re-run an initializer for a component that is already mounted —
    // a rerender with new params would assert nothing about the second case.
    const stay = makeStayDetail();

    const { unmount } = render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityOf(stay.id)}
        searchParams={{}}
      />,
    );

    // Nothing to reserve yet: no Reserve LINK anywhere. The desktop panel shows a real
    // disabled button, which is a different role on purpose — see the note in the panel.
    expect(screen.queryAllByRole('link', { name: /reserve/i })).toHaveLength(0);
    expect(screen.getByRole('button', { name: /reserve/i })).toBeDisabled();
    unmount();

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityOf(stay.id)}
        searchParams={{ checkIn: '2026-07-01', checkOut: '2026-07-03', guests: '2' }}
      />,
    );

    // Both mounts now offer a live Reserve, and the date trigger shrinks to make room.
    expect(screen.getAllByRole('link', { name: /reserve/i })).toHaveLength(2);
    expect(screen.getByRole('button', { name: /^dates$/i })).toBeInTheDocument();
  });

  it('prices the trip with the shared helper, so the estimate matches checkout', () => {
    // REGRESSION: this panel taxed the subtotal alone while the server taxes subtotal +
    // cleaning fee, so the details page quoted less than checkout did for one trip.
    const stay = makeStayDetail({ nightlyPriceCents: 10_000, cleaningFeeCents: 2_500 });
    const expected = computeBookingPrice({
      nightlyPriceCents: 10_000,
      cleaningFeeCents: 2_500,
      checkIn: '2026-04-12',
      checkOut: '2026-04-14',
    });

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityOf(stay.id)}
        searchParams={{ checkIn: '2026-04-12', checkOut: '2026-04-14' }}
      />,
    );

    // €245.25 appears twice: the breakdown's Total and the phone bar's running total.
    expect(expected.totalCents).toBe(24_525);
    expect(screen.getAllByText('€245.25').length).toBeGreaterThan(0);
  });

  it('counts nights on the half-open range', () => {
    const stay = makeStayDetail({ nightlyPriceCents: 10_000 });

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityOf(stay.id)}
        searchParams={{ checkIn: '2026-04-12', checkOut: '2026-04-15' }}
      />,
    );

    expect(screen.getAllByText(/3 nights?/).length).toBeGreaterThan(0);
  });

  it('prefills dates and guests from the search URL', () => {
    // Why this matters: stay cards carry the applied checkIn/checkOut/guests into
    // details, so a visitor who searched with dates does not enter them twice.
    const stay = makeStayDetail({ maxGuests: 6 });

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityOf(stay.id)}
        searchParams={{ checkIn: '2026-06-01', checkOut: '2026-06-05', guests: '4' }}
      />,
    );

    expect(screen.getByRole('spinbutton', { name: /guests/i })).toHaveValue(4);
  });

  it('carries the trip onward in the Reserve link', () => {
    const stay = makeStayDetail({ slug: 'test-stay' });

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityOf(stay.id)}
        searchParams={{ checkIn: '2026-07-01', checkOut: '2026-07-03', guests: '2' }}
      />,
    );

    for (const link of screen.getAllByRole('link', { name: /reserve/i })) {
      expect(link).toHaveAttribute('href', expect.stringContaining('checkIn=2026-07-01'));
      expect(link).toHaveAttribute('href', expect.stringContaining('checkOut=2026-07-03'));
      expect(link).toHaveAttribute('href', expect.stringContaining('guests=2'));
    }
  });

  it('will not let a party larger than the stay reserve', () => {
    const stay = makeStayDetail({ maxGuests: 2 });

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityOf(stay.id)}
        searchParams={{ checkIn: '2026-07-01', checkOut: '2026-07-03', guests: '9' }}
      />,
    );

    // Dates are set, so the only thing standing in the way is the party size — and the
    // way out is to change it, which means the fields, which means "Choose dates".
    expect(screen.getByRole('button', { name: /choose dates/i })).toBeInTheDocument();
    expect(screen.queryAllByRole('link', { name: /reserve/i })).toHaveLength(0);
    expect(screen.getByRole('button', { name: /reserve/i })).toBeDisabled();
  });

  it('lets a visitor book today, and never a day that has gone', () => {
    // REGRESSION, and it only ever showed itself west of Greenwich. The disabled matcher
    // was `{ before: new Date(todayIso()) }` — UTC midnight — while react-day-picker
    // compares local-midnight days. In São Paulo (which `vitest.config.ts` pins the suite
    // to) that boundary lands at 21:00 the PREVIOUS evening, so the calendar disabled
    // today and offered yesterday. Every unit test passed, because they all ran in UTC.
    const stay = makeStayDetail();
    const today = todayIso();

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityOf(stay.id)}
        searchParams={{}}
      />,
    );

    const todayCell = document.querySelector(`td[data-day="${today}"] button`);
    expect(todayCell).not.toBeNull();
    expect(todayCell).toBeEnabled();

    // Stronger than probing yesterday alone, which may not even be rendered when the
    // month opens on a Sunday: nothing already past is bookable, whatever is on screen.
    for (const cell of document.querySelectorAll('td[data-day]')) {
      if ((cell.getAttribute('data-day') ?? '') < today) {
        expect(cell.querySelector('button')).toBeDisabled();
      }
    }
  });

  it('accepts blocked ranges without falling over', () => {
    // Why this matters: the end of a blocked range is exclusive on the wire and inclusive
    // in react-day-picker, so it is shifted back a day on the way in.
    const stay = makeStayDetail();

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityOf(stay.id, [{ start: '2026-05-10', end: '2026-05-15' }])}
        searchParams={{}}
      />,
    );

    expect(screen.getByRole('spinbutton', { name: /guests/i })).toBeInTheDocument();
  });

  it('labels the displayed total as an estimate', () => {
    const stay = makeStayDetail();

    render(
      <StayDetailsBookingPanel
        stay={stay}
        availabilityResource={availabilityOf(stay.id)}
        searchParams={{ checkIn: '2026-09-01', checkOut: '2026-09-03' }}
      />,
    );

    expect(screen.getByText(/this is an estimate/i)).toBeInTheDocument();
    expect(screen.getByText(/confirmed at checkout/i)).toBeInTheDocument();
  });
});
