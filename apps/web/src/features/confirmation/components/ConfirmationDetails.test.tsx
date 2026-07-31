import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { BookingWithStayModel } from '@calator/schemas/booking';
import { nightsBetween } from '@calator/schemas/date-range';

import { makeStay } from '~/test/fixtures.ts';

import { ConfirmationDetails } from './ConfirmationDetails.tsx';

const mockBooking: BookingWithStayModel = {
  id: 'bk_123',
  confirmationCode: 'CAL-7F3K9Q',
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
  stay: makeStay({
    name: 'Alfama Tile House',
    city: 'Lisbon',
    nightlyPriceCents: 12_000,
  }),
};

describe('ConfirmationDetails', () => {
  it('displays the confirmation code prominently', () => {
    // WHY: The confirmation code is the booking's unique handle — speakable over a phone,
    // easy to read aloud and select. It must be rendered prominently, not buried.
    render(<ConfirmationDetails booking={mockBooking} />);

    expect(screen.getByText('CAL-7F3K9Q')).toBeInTheDocument();
  });

  it('shows the booking status as a badge', () => {
    // WHY: Status must be visible and unambiguous. A badge is the design system's
    // non-interactive status indicator.
    render(<ConfirmationDetails booking={mockBooking} />);

    // The LABEL, not the enum. `booking.status` is a wire value; rendering it raw would
    // put `confirmed` on a receipt and ship whatever the enum is renamed to next.
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
  });

  it('displays the guest name and email from the booking', () => {
    // WHY: The guest details are part of the receipt — they confirm who the booking is for.
    render(<ConfirmationDetails booking={mockBooking} />);

    expect(screen.getByText('Maya Santos')).toBeInTheDocument();
    expect(screen.getByText('maya@example.com')).toBeInTheDocument();
  });

  it('renders the server money figures verbatim, never recomputing them', () => {
    // WHY: The client's estimated total is for display only. Once the server has spoken,
    // its numbers are the charged amounts. Recomputing them client-side is a chance to
    // disagree with the receipt.
    render(<ConfirmationDetails booking={mockBooking} />);

    // Check for the total
    expect(screen.getByText(/€561.35/)).toBeInTheDocument();
    // Check for subtotal
    expect(screen.getByText(/€480/)).toBeInTheDocument();
    // Check for cleaning fee
    expect(screen.getByText(/€35/)).toBeInTheDocument();
    // Check for taxes
    expect(screen.getByText(/€46.35/)).toBeInTheDocument();
  });

  it('calculates nights correctly from the check-in and check-out dates', () => {
    // WHY: Nights must be computed via `nightsBetween`, not reinvented. Ranges are
    // half-open [checkIn, checkOut), and the helper is tested once in schemas.
    render(<ConfirmationDetails booking={mockBooking} />);

    const nights = nightsBetween(mockBooking.checkIn, mockBooking.checkOut);
    expect(screen.getByText(`${nights} nights`)).toBeInTheDocument();
  });

  it('formats the nightly rate as money rather than dividing cents', () => {
    // WHY: this line read `${nightlyPriceCents / 100}` and printed `120` — a float, with
    // no currency. Money is integer cents until the render edge, and `MoneyText` is that
    // edge. Asserting the formatted string is how the shortcut stays closed.
    render(<ConfirmationDetails booking={mockBooking} />);

    // Queried through the nested node rather than the whole phrase: `MoneyText` renders a
    // `<span>`, and testing-library's default matcher only reads an element's own direct
    // text — which is the point, since the rate being its own element is what makes it
    // formatted money rather than an interpolated number.
    // `€120`, not `€120.00`: `formatMoney` drops the fraction on round amounts.
    const rate = screen.getByText('€120');

    expect(rate.parentElement).toHaveTextContent('4 nights × €120');
  });

  it('does not print a tax rate it would have to keep in sync', () => {
    // WHY: `TAX_RATE` is owned server-side and applied to the charged total. A hardcoded
    // "(9%)" on the receipt becomes a false statement the day it changes, and deriving it
    // is float arithmetic (`0.09 * 100` is 9.000000000000002).
    render(<ConfirmationDetails booking={mockBooking} />);

    expect(screen.getByText('Taxes')).toBeInTheDocument();
    expect(screen.queryByText(/Taxes \(/)).not.toBeInTheDocument();
  });

  it('frames the demo nature honestly', () => {
    // WHY: AGENTS.md — mocks are framed as mocks, never dressed up as real. A demo
    // booking that pretends to have charged a card is a trap for the user.
    render(<ConfirmationDetails booking={mockBooking} />);

    expect(screen.getByText(/this is a demo booking/i)).toBeInTheDocument();
    expect(screen.getByText(/no email was sent/i)).toBeInTheDocument();
    expect(screen.getByText(/no card was charged/i)).toBeInTheDocument();
  });

  it('provides a way back to search', () => {
    // WHY: A dead-end confirmation is a design failure. The user must have a clear path
    // onward, including back to search to book another stay.
    render(<ConfirmationDetails booking={mockBooking} />);

    const backLink = screen.getByRole('link', { name: /back to search/i });
    expect(backLink).toHaveAttribute('href', '/stays');
  });

  it('keeps a space between the stay name and the rest of the sentence', () => {
    // WHY: this shipped as "Your stay at Alfama Tile Houseis confirmed." The source bytes
    // were correct — the space after the JSX expression was lost downstream, so reading
    // the file could never find it. The sentence is now built from an element and explicit
    // text rather than from bare whitespace around an expression, and this asserts the
    // rendered result instead of the source, because the rendered result is what broke.
    render(<ConfirmationDetails booking={mockBooking} />);

    const sentence = screen.getByText(/is confirmed\./);

    // `toHaveTextContent` normalizes whitespace, which would paper over the very bug this
    // exists to catch — a missing space normalizes to nothing. Read the string directly.
    expect(sentence.textContent).toContain('Your stay at Alfama Tile House is confirmed.');
  });

  it('provides a link to the stay details', () => {
    // WHY: The user might want to view the stay they just booked — reviews, amenities,
    // location. The confirmation should link to it, not make them search for it again.
    render(<ConfirmationDetails booking={mockBooking} />);

    const stayLink = screen.getByRole('link', { name: /view stay details/i });
    expect(stayLink).toHaveAttribute('href', '/stays/alfama-tile-house');
  });
});
