import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { API_ERROR_CODE } from '@calator/schemas/api';
import * as bookingsModule from '@calator/sdk/bookings';
import { ApiError } from '@calator/sdk/errors';
import * as staysModule from '@calator/sdk/stays';

import { ERROR_MESSAGE_BY_STATUS } from '~/features/common/components/StateError.tsx';
import * as currentUserModule from '~/features/common/context/CurrentUser.context.tsx';

import { CheckoutContent } from './CheckoutContent.tsx';

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(),
}));

vi.mock('@calator/sdk/stays');
vi.mock('@calator/sdk/bookings');
vi.mock('~/features/common/context/CurrentUser.context.tsx');

/**
 * Read from the shared lookup so this spec asserts the sentence the app actually shows.
 * The fallback is loud on purpose: `?? ''` would let `getByText('')` match nothing and
 * report a missing element, hiding the real cause — the 409 entry having been removed.
 */
const CONFLICT_MESSAGE = ERROR_MESSAGE_BY_STATUS[409] ?? 'NO 409 MESSAGE IS REGISTERED';

// WHY: Ensures the decline card triggers client-side failure before network call.
describe('CheckoutContent', () => {
  const mockPush = vi.fn();
  const mockStay = {
    id: 'stay-1',
    slug: 'cozy-loft-dublin',
    name: 'Cozy Downtown Loft',
    images: ['https://picsum.photos/seed/stay-1/800/600'],
    city: 'Dublin',
    type: 'apartment' as const,
    nightlyPriceCents: 15000,
    cleaningFeeCents: 5000,
  };

  const mockUser = {
    id: 'user-1',
    name: 'Maya Santos',
    email: 'maya@example.com',
    avatarUrl: 'https://i.pravatar.cc/150?u=demo',
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (useRouter as ReturnType<typeof vi.fn>).mockReturnValue({ push: mockPush });
    vi.spyOn(staysModule, 'getStayDetail').mockResolvedValue(mockStay as never);
    vi.spyOn(currentUserModule, 'useCurrentUser').mockReturnValue({
      user: mockUser,
      isLoading: false,
      isPending: false,
      enter: vi.fn(),
      leave: vi.fn(),
    });
  });

  it('renders the checkout form with prefilled guest details', async () => {
    render(
      <CheckoutContent
        slug="cozy-loft-dublin"
        checkIn="2026-08-01"
        checkOut="2026-08-04"
        guests={2}
      />,
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('Maya Santos')).toBeInTheDocument();
      expect(screen.getByDisplayValue('maya@example.com')).toBeInTheDocument();
    });
  });

  it('shows the decline card hint in the payment section', async () => {
    render(
      <CheckoutContent
        slug="cozy-loft-dublin"
        checkIn="2026-08-01"
        checkOut="2026-08-04"
        guests={2}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText(/4000 0000 0000 0002/)).toBeInTheDocument();
    });
  });

  it('short-circuits to decline state when magic card is entered', async () => {
    const user = userEvent.setup();

    render(
      <CheckoutContent
        slug="cozy-loft-dublin"
        checkIn="2026-08-01"
        checkOut="2026-08-04"
        guests={2}
      />,
    );

    await waitFor(() => {
      expect(screen.getByLabelText('Card number')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText('Card number'), '4000 0000 0000 0002');
    await user.type(screen.getByLabelText('Expiry'), '12/28');
    await user.type(screen.getByLabelText('CVC'), '123');
    await user.click(screen.getByRole('button', { name: /complete booking/i }));

    await waitFor(() => {
      expect(screen.getByText('Payment declined')).toBeInTheDocument();
    });

    // createBooking should NOT have been called
    expect(bookingsModule.createBooking).not.toHaveBeenCalled();
  });

  it('navigates to confirmation on successful booking', async () => {
    const user = userEvent.setup();
    const mockBooking = {
      confirmationCode: 'CAL-7F3K9Q',
      id: 'booking-1',
      stay: mockStay,
    };

    vi.spyOn(bookingsModule, 'createBooking').mockResolvedValue(mockBooking as never);

    render(
      <CheckoutContent
        slug="cozy-loft-dublin"
        checkIn="2026-08-01"
        checkOut="2026-08-04"
        guests={2}
      />,
    );

    await waitFor(() => {
      expect(screen.getByLabelText('Card number')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText('Card number'), '4242 4242 4242 4242');
    await user.type(screen.getByLabelText('Expiry'), '12/28');
    await user.type(screen.getByLabelText('CVC'), '123');
    await user.click(screen.getByRole('button', { name: /complete booking/i }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/bookings/CAL-7F3K9Q');
    });
  });

  it('shows 409 conflict error with recovery path', async () => {
    const user = userEvent.setup();

    vi.spyOn(bookingsModule, 'createBooking').mockRejectedValue(
      new ApiError(409, API_ERROR_CODE.conflict, 'Dates unavailable'),
    );

    render(
      <CheckoutContent
        slug="cozy-loft-dublin"
        checkIn="2026-08-01"
        checkOut="2026-08-04"
        guests={2}
      />,
    );

    await waitFor(() => {
      expect(screen.getByLabelText('Card number')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText('Card number'), '4242 4242 4242 4242');
    await user.type(screen.getByLabelText('Expiry'), '12/28');
    await user.type(screen.getByLabelText('CVC'), '123');
    await user.click(screen.getByRole('button', { name: /complete booking/i }));

    await waitFor(() => {
      expect(screen.getByText('Dates no longer available')).toBeInTheDocument();
      expect(screen.getByText(CONFLICT_MESSAGE)).toBeInTheDocument();
    });

    // A LINK, not a button: the only way out of a conflict is a different screen, and it
    // is rendered through `Button asChild` so it looks like an action while remaining
    // navigation — middle-clickable, and announced to a screen reader as a destination.
    expect(screen.getByRole('link', { name: /back to the calendar/i })).toHaveAttribute(
      'href',
      '/stays/cozy-loft-dublin',
    );
  });

  it('separates a generic failure from a conflict', async () => {
    const user = userEvent.setup();

    vi.spyOn(bookingsModule, 'createBooking').mockRejectedValue(new Error('network down'));

    render(
      <CheckoutContent
        slug="cozy-loft-dublin"
        checkIn="2026-08-01"
        checkOut="2026-08-04"
        guests={2}
      />,
    );

    await waitFor(() => {
      expect(screen.getByLabelText('Card number')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText('Card number'), '4242 4242 4242 4242');
    await user.type(screen.getByLabelText('Expiry'), '12/28');
    await user.type(screen.getByLabelText('CVC'), '123');
    await user.click(screen.getByRole('button', { name: /complete booking/i }));

    await waitFor(() => {
      expect(screen.getByText('Booking failed')).toBeInTheDocument();
    });

    // The distinction is load-bearing: a conflict sends the traveller back to the
    // calendar, a transport failure asks them to press the same button again. Anything
    // that is not a 409 must NOT offer the calendar as the fix.
    expect(screen.queryByRole('link', { name: /back to the calendar/i })).not.toBeInTheDocument();
    expect(screen.getByText(/nothing was charged/i)).toBeInTheDocument();
  });

  it('sends no money fields and no userId across the wire', async () => {
    const user = userEvent.setup();

    vi.spyOn(bookingsModule, 'createBooking').mockResolvedValue({
      confirmationCode: 'CAL-7F3K9Q',
    } as never);

    render(
      <CheckoutContent
        slug="cozy-loft-dublin"
        checkIn="2026-08-01"
        checkOut="2026-08-04"
        guests={2}
      />,
    );

    await waitFor(() => {
      expect(screen.getByLabelText('Card number')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText('Card number'), '4242 4242 4242 4242');
    await user.type(screen.getByLabelText('Expiry'), '12/28');
    await user.type(screen.getByLabelText('CVC'), '123');
    await user.click(screen.getByRole('button', { name: /complete booking/i }));

    await waitFor(() => expect(bookingsModule.createBooking).toHaveBeenCalled());

    // Pinned as a test rather than trusted to review, because this is the repo's flat
    // prohibition: a price in the body means a booking costs whatever the caller says,
    // and a `userId` in the body means a caller books as anyone. Identity is resolved
    // from the cookie server-side; the total is recomputed from the stay.
    //
    // `toHaveBeenCalledWith` against a whole literal is deliberate — it fails on an EXTRA
    // key, not just a wrong one, which is the only shape of assertion that can catch a
    // `totalCents` or a `cardNumber` being added to the payload later.
    expect(bookingsModule.createBooking).toHaveBeenCalledWith({
      stayId: 'stay-1',
      checkIn: '2026-08-01',
      checkOut: '2026-08-04',
      guests: 2,
      guestName: 'Maya Santos',
      guestEmail: 'maya@example.com',
      payment: { mock: true },
    });
  });
});
