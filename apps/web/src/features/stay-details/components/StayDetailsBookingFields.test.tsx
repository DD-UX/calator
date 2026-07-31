import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { computeBookingPrice } from '@calator/schemas/money';

import { StayDetailsBookingFields } from './StayDetailsBookingFields.tsx';

const BASE = {
  nightlyPriceCents: 10_000,
  cleaningFeeCents: 2_500,
  maxGuests: 4,
  checkIn: undefined,
  checkOut: undefined,
  guests: 2,
  disabledDates: [],
  price: null,
  onRangeChange: vi.fn(),
  onGuestsChange: vi.fn(),
};

describe('StayDetailsBookingFields', () => {
  it('offers a calendar and a guests input', () => {
    // Why this matters: these two controls ARE the booking. They used to render only
    // inside a `hidden lg:block` panel, which meant a phone had neither.
    render(<StayDetailsBookingFields {...BASE} />);

    expect(screen.getByRole('grid')).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: /guests/i })).toBeInTheDocument();
  });

  it('prints no price table until a trip exists', () => {
    // Why this matters: "no dates yet" is not "a trip that costs nothing" — a €25
    // cleaning fee shown against zero nights invites the question of what it is for.
    render(<StayDetailsBookingFields {...BASE} />);

    expect(screen.queryByText(/cleaning fee/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^total$/i)).not.toBeInTheDocument();
  });

  it('shows the breakdown the shared money helper produced, not its own arithmetic', () => {
    // REGRESSION: this panel used to compute tax itself, on the subtotal ALONE, while
    // `computeBookingPrice` (which the route handler, checkout and the seed all use)
    // taxes subtotal + cleaning fee. The estimate here was therefore lower than the one
    // checkout showed for the very same trip. Asserting against the helper's own output
    // means the two can never drift again without this failing.
    const price = computeBookingPrice({
      nightlyPriceCents: 10_000,
      cleaningFeeCents: 2_500,
      checkIn: '2026-04-12',
      checkOut: '2026-04-14',
    });

    render(
      <StayDetailsBookingFields
        {...BASE}
        checkIn="2026-04-12"
        checkOut="2026-04-14"
        price={price}
      />,
    );

    // 2 nights × €100 = €200, +€25 cleaning, tax on €225 = €20.25, total €245.25.
    expect(price.taxesCents).toBe(2_025);
    expect(screen.getByText('€20.25')).toBeInTheDocument();
    expect(screen.getByText('€245.25')).toBeInTheDocument();
  });

  it('counts nights on the half-open range', () => {
    // Why this matters: the checkout day is the day you leave, not a night you paid for.
    const price = computeBookingPrice({
      nightlyPriceCents: 10_000,
      cleaningFeeCents: 0,
      checkIn: '2026-04-12',
      checkOut: '2026-04-15',
    });

    render(
      <StayDetailsBookingFields
        {...BASE}
        checkIn="2026-04-12"
        checkOut="2026-04-15"
        price={price}
      />,
    );

    expect(screen.getAllByText(/3 nights/).length).toBeGreaterThan(0);
  });

  it('says "night" once and "nights" otherwise', () => {
    const price = computeBookingPrice({
      nightlyPriceCents: 10_000,
      cleaningFeeCents: 0,
      checkIn: '2026-04-12',
      checkOut: '2026-04-13',
    });

    render(
      <StayDetailsBookingFields
        {...BASE}
        checkIn="2026-04-12"
        checkOut="2026-04-13"
        price={price}
      />,
    );

    expect(screen.getAllByText(/1 night(?!s)/).length).toBeGreaterThan(0);
  });

  it('never calls the displayed total final', () => {
    // Why this matters: AGENTS.md — the server recomputes the price, so the client total
    // is display only and the copy must not imply otherwise.
    const price = computeBookingPrice({
      nightlyPriceCents: 10_000,
      cleaningFeeCents: 2_500,
      checkIn: '2026-04-12',
      checkOut: '2026-04-14',
    });

    render(
      <StayDetailsBookingFields
        {...BASE}
        checkIn="2026-04-12"
        checkOut="2026-04-14"
        price={price}
      />,
    );

    expect(screen.getByText(/this is an estimate/i)).toBeInTheDocument();
    expect(screen.getByText(/confirmed at checkout/i)).toBeInTheDocument();
  });

  it('reports guest changes upward rather than holding them', () => {
    // Why this matters: the component is controlled — the bottom bar on a phone prints a
    // total from the same state, and two copies of a draft that must agree is a bug.
    const onGuestsChange = vi.fn();
    render(<StayDetailsBookingFields {...BASE} onGuestsChange={onGuestsChange} />);

    fireGuests(screen.getByRole('spinbutton', { name: /guests/i }), '3');

    expect(onGuestsChange).toHaveBeenCalledWith(3);
  });

  it('floors an unparseable guest count at one rather than NaN', () => {
    // Why this matters: clearing a number input yields '', and `parseInt('')` is NaN —
    // which would propagate into the price and render "€NaN".
    const onGuestsChange = vi.fn();
    render(<StayDetailsBookingFields {...BASE} onGuestsChange={onGuestsChange} />);

    fireGuests(screen.getByRole('spinbutton', { name: /guests/i }), '');

    expect(onGuestsChange).toHaveBeenCalledWith(1);
  });

  it('states the guest ceiling', () => {
    render(<StayDetailsBookingFields {...BASE} maxGuests={4} />);

    expect(screen.getByText(/max 4 guests/i)).toBeInTheDocument();
  });

  it('says "guest" once', () => {
    render(<StayDetailsBookingFields {...BASE} maxGuests={1} />);

    expect(screen.getByText(/max 1 guest(?!s)/i)).toBeInTheDocument();
  });

  it('reports a chosen day upward as an ISO date', async () => {
    // Why this matters: react-day-picker hands back a local-midnight Date, and reading
    // its UTC fields would shift the day backwards for anyone west of Greenwich.
    const onRangeChange = vi.fn();
    render(<StayDetailsBookingFields {...BASE} onRangeChange={onRangeChange} />);

    const day = document.querySelector('td[data-day] button:not([disabled])');
    expect(day).not.toBeNull();
    await userEvent.click(day as HTMLElement);

    expect(onRangeChange).toHaveBeenCalledOnce();
    expect(onRangeChange.mock.calls[0]?.[0].checkIn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

/** `userEvent.type` appends; a controlled number input needs the whole value replaced. */
function fireGuests(input: HTMLElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
