import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Calendar } from './Calendar.tsx';

/**
 * Every test pins the month.
 *
 * A Calendar suite that renders "today" asserts something different on the 1st than on
 * the 31st, and goes red once a month for reasons that have nothing to do with the
 * component — the worst kind of failure, because the fix is to re-run it.
 *
 * `defaultMonth` rather than `month`: `month` is the CONTROLLED prop, and passing it
 * without `onMonthChange` pins the view so the nav buttons do nothing — which would let
 * a navigation test pass against a calendar that cannot navigate.
 */
const JANUARY_2025 = new Date(2025, 0, 1);
const BLOCKED_DAY = new Date(2025, 0, 15);

describe('Calendar', () => {
  it('renders the month it is given', () => {
    render(<Calendar mode="single" defaultMonth={JANUARY_2025} />);

    expect(screen.getByText('January 2025')).toBeInTheDocument();
  });

  it('gives both nav buttons accessible names', () => {
    render(<Calendar mode="single" defaultMonth={JANUARY_2025} />);

    expect(screen.getByRole('button', { name: /previous month/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /next month/i })).toBeInTheDocument();
  });

  it('navigates to the next month', async () => {
    const user = userEvent.setup();
    render(<Calendar mode="single" defaultMonth={JANUARY_2025} />);

    await user.click(screen.getByRole('button', { name: /next month/i }));

    expect(screen.getByText('February 2025')).toBeInTheDocument();
  });

  it('reports the clicked day to onSelect', async () => {
    const user = userEvent.setup();
    const handleSelect = vi.fn();

    render(<Calendar mode="single" defaultMonth={JANUARY_2025} onSelect={handleSelect} />);

    await user.click(screen.getByRole('button', { name: /january 20th, 2025/i }));

    expect(handleSelect).toHaveBeenCalledTimes(1);
    // Asserting on the argument, not just the call count, is what separates "the handler
    // fired" from "the handler fired with the day the user actually pressed".
    expect(handleSelect.mock.calls[0]?.[0]).toEqual(new Date(2025, 0, 20));
  });

  /**
   * The load-bearing test of this file: letting a blocked date through is the one failure
   * a booking calendar cannot have, and "it looks greyed out" is a different claim.
   *
   * react-day-picker v10 renders an unavailable day as a native `<button disabled>` — NOT
   * as `aria-disabled` — so the guarantee is the browser's. The assertion names that real
   * mechanism; a test that probed `aria-disabled` would read `null` and, guarded by an
   * `if`, would quietly assert nothing at all.
   */
  it('does not emit a disabled date on click', async () => {
    const user = userEvent.setup();
    const handleSelect = vi.fn();

    render(
      <Calendar
        mode="single"
        defaultMonth={JANUARY_2025}
        disabled={[BLOCKED_DAY]}
        onSelect={handleSelect}
      />,
    );

    const blocked = screen.getByRole('button', { name: /january 15th, 2025/i });
    expect(blocked).toBeDisabled();

    await user.click(blocked);

    expect(handleSelect).not.toHaveBeenCalled();
  });

  it('leaves every other day selectable', async () => {
    const user = userEvent.setup();
    const handleSelect = vi.fn();

    render(
      <Calendar
        mode="single"
        defaultMonth={JANUARY_2025}
        disabled={[BLOCKED_DAY]}
        onSelect={handleSelect}
      />,
    );

    // The blocked day's NEIGHBOUR, specifically: an over-broad `disabled` matcher that
    // swept up the surrounding days would still pass the test above.
    const neighbour = screen.getByRole('button', { name: /january 16th, 2025/i });
    expect(neighbour).toBeEnabled();

    await user.click(neighbour);

    expect(handleSelect).toHaveBeenCalledTimes(1);
  });

  /**
   * Half-open range semantics, asserted rather than described in a comment.
   *
   * `[checkIn, checkOut)` means the `to` day is the day you LEAVE — not a booked night —
   * so the component styles it distinctly from the nights in between. That distinction is
   * carried entirely by the `range_start` / `range_middle` / `range_end` class slots:
   * react-day-picker v10 marks EVERY day in a range with the same `data-selected="true"`
   * and exposes no `data-range-*` attributes, so the DOM alone cannot tell the checkout
   * day from a booked night — only the class slots can.
   *
   * Probing through overridden class names rather than the component's own token classes
   * keeps the test pointed at the routing (does the end slot land on the 15th?) instead of
   * at the styling, which is free to change without breaking this. It also exercises the
   * `...classNames` merge, since a caller override that failed to win would find nothing.
   */
  it('marks the range end distinctly from the nights inside the range', () => {
    render(
      <Calendar
        mode="range"
        defaultMonth={JANUARY_2025}
        selected={{ from: new Date(2025, 0, 10), to: new Date(2025, 0, 15) }}
        classNames={{
          range_start: 'probe-start',
          range_middle: 'probe-middle',
          range_end: 'probe-end',
        }}
      />,
    );

    expect(document.querySelector('.probe-start')?.textContent?.trim()).toBe('10');
    expect(document.querySelector('.probe-end')?.textContent?.trim()).toBe('15');
    // Nights 11–14 sit inside the range; the 10th is the start and the 15th is the end,
    // so neither is a "middle" day. Four is the number that makes the half-open reading
    // correct — five would mean the checkout day had been counted as a night.
    expect(document.querySelectorAll('.probe-middle')).toHaveLength(4);
  });

  it('merges a caller className onto the root without dropping its own', () => {
    const { container } = render(
      <Calendar mode="single" defaultMonth={JANUARY_2025} className="custom-class" />,
    );

    const root = container.querySelector('.custom-class');
    expect(root).toBeInTheDocument();
    // `cn()` merges the caller's class LAST but must not discard the component's own —
    // asserting only on the custom class would pass even if `p-3` had been clobbered.
    expect(root).toHaveClass('p-3');
  });
});
