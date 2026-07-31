import { render, screen } from '@testing-library/react';
import Link from 'next/link';
import { describe, expect, it } from 'vitest';

import { CheckoutErrorNotice } from './CheckoutErrorNotice.tsx';

describe('CheckoutErrorNotice', () => {
  it('announces itself, because it appears after a submit rather than on load', () => {
    render(
      <CheckoutErrorNotice title="Payment declined">Try a different card.</CheckoutErrorNotice>,
    );

    // `role="alert"` is the whole reason this is a component and not a div: a traveller who
    // pressed the button and is watching the spinner must be TOLD the outcome, not left to
    // discover a box that appeared below the fold.
    const alert = screen.getByRole('alert');

    expect(alert).toHaveTextContent('Payment declined');
    expect(alert).toHaveTextContent('Try a different card.');
  });

  it('renders no action element when the failure has no way out', () => {
    render(<CheckoutErrorNotice title="Booking failed">Nothing was charged.</CheckoutErrorNotice>);

    // A decline is retried in place, so it ships no action. Rendering an empty slot anyway
    // would leave a gap under the copy from the parent's `gap="sm"`.
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders the action when the failure needs a different screen', () => {
    render(
      <CheckoutErrorNotice
        title="Dates no longer available"
        action={<Link href="/stays/cozy-loft">Back to the calendar</Link>}
      >
        Those dates were just taken.
      </CheckoutErrorNotice>,
    );

    expect(screen.getByRole('link', { name: 'Back to the calendar' })).toHaveAttribute(
      'href',
      '/stays/cozy-loft',
    );
  });
});
