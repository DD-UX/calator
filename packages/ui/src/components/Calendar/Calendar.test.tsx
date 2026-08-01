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
   * The regression guard for a bug this component has now shipped TWICE: painting a state
   * onto the element the library does not mark.
   *
   * react-day-picker v10 puts day state on the `<td>` CELL — `data-selected="true"`,
   * `data-disabled="true"`, `data-today="true"` — and puts none of it on the `<button>`
   * inside. Both bugs were the same shape: styling hung off a variant (`aria-selected:`,
   * then `aria-disabled:`) that matched nothing, so the component type-checked, linted,
   * passed its whole suite, and rendered a selected date identical to an unselected one.
   * Only a human looking at it caught it.
   *
   * What makes this test a guard rather than a restatement is that it never mentions a
   * colour. It asserts the ROUTING — the element the library marks is the element our
   * class lands on — which is the fact that was false. Restyle selection however you like;
   * move it back onto the button and this goes red.
   */
  it('paints selection onto the element that carries the selection state', () => {
    render(
      <Calendar
        mode="single"
        defaultMonth={JANUARY_2025}
        selected={new Date(2025, 0, 20)}
        classNames={{ selected: 'probe-selected' }}
      />,
    );

    const marked = document.querySelector('[data-selected="true"]');
    expect(marked).toBeInTheDocument();
    expect(marked).toHaveClass('probe-selected');
    // Named explicitly, because "some element got the class" is the weaker claim that the
    // broken version could also have satisfied: it is the CELL that is marked, and the
    // button inside it is not.
    expect(marked?.tagName).toBe('TD');
    expect(screen.getByRole('button', { name: /january 20th, 2025/i })).not.toHaveClass(
      'probe-selected',
    );
  });

  /**
   * An OUTSIDE day that gets selected must not stay muted.
   *
   * The 28th of the previous month sits in this month's first row and is a real, clickable
   * day — and for the first days of a month it is where "today" lives, which is how a user
   * found this: picking it filled the cell accent and left the numeral grey on top of it.
   * Cause was a specificity tie, not a routing miss: `outside`'s `text-ink-subtle` and
   * `selected`'s `text-accent-contrast` are both (0,1,0), so Tailwind's emission order broke
   * the tie. (NOT a `cn()`/tailwind-merge problem — react-day-picker joins these slot strings
   * itself and the merged list never passes through `cn()`.)
   *
   * jsdom computes no cascade, so a unit test cannot read the colour that actually won; the
   * pixel proof is the a11y sweep and the browser pass. What IS checkable here, and what was
   * false before, is that the muting rule is CONDITIONAL — `not-data-selected:` compiles to
   * `&:not([data-selected])`, so it stops matching instead of competing. Go back to an
   * unconditional `text-*` on this slot and the tie comes back; this goes red first.
   */
  it('does not mute an outside day once it is selected', () => {
    render(
      <Calendar mode="single" defaultMonth={JANUARY_2025} selected={new Date(2024, 11, 29)} />,
    );

    const cell = document.querySelector('td[data-outside][data-selected="true"]');
    expect(cell).toBeInTheDocument();
    expect(cell).toHaveClass('not-data-selected:text-ink-subtle');
    // The naked utility is what tied with `selected`; its absence is the actual fix.
    expect(cell).not.toHaveClass('text-ink-subtle');
  });

  /**
   * Half-open range semantics, asserted rather than described in a comment.
   *
   * `[checkIn, checkOut)` means the `to` day is the day you LEAVE — not a booked night.
   * Both ENDPOINTS are painted alike (they are the two dates the user chose); what sets
   * the checkout day apart from a booked night is that it is an endpoint at all, and the
   * night count beside the grid. That distinction is carried entirely by the
   * `range_start` / `range_middle` / `range_end` class slots:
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

  /**
   * A sold-out night and a square that merely belongs to last month were measured
   * rendering identically — both `text-ink-subtle`, rgb(120,101,87) to the pixel. On the
   * one screen whose whole job is choosing dates, the grid was saying "you cannot have
   * this" in the same voice as "this box is padding".
   *
   * jsdom resolves no cascade, so this cannot read the line back off the glyph — the
   * pixel proof is the browser pass. What it CAN pin is the two facts the fix rests on,
   * both of which would break silently:
   *
   * 1. The rule is CONDITIONAL. An unconditional `line-through` on this slot would strike
   *    December's tail as well, asserting those nights are taken when the grid is not
   *    talking about them yet.
   * 2. react-day-picker still marks the distinction at all. `:not([data-outside])` is only
   *    a distinction while an in-month blocked cell lacks that attribute and an outside one
   *    carries it; the day the library stops marking it, the negation matches everything
   *    and every greyed day gets struck. That is a routing fact, and it is the kind this
   *    component has already shipped wrong twice.
   */
  it("strikes a sold-out night without striking last month's tail", () => {
    render(
      <Calendar
        mode="single"
        defaultMonth={JANUARY_2025}
        disabled={[BLOCKED_DAY, { before: new Date(2025, 0, 1) }]}
      />,
    );

    const soldOut = document.querySelector('td[data-disabled="true"]:not([data-outside])');
    const lastMonth = document.querySelector('td[data-outside][data-disabled="true"]');

    // Both exist, which is the routing half: the library is still drawing the line the
    // CSS negation depends on.
    expect(soldOut?.textContent?.trim()).toBe('15');
    expect(lastMonth?.textContent?.trim()).toBe('29');

    // And the rule is written to respect it. Aimed at the `<button>` deliberately —
    // `<button>` is an inline-block, and CSS does not propagate text decoration into
    // atomic inline-level descendants, so a naked `line-through` on the cell would draw
    // a line through nothing at all.
    expect(soldOut).toHaveClass('not-data-outside:[&_button]:line-through');
    // Split on whitespace rather than matching the string: the conditional class CONTAINS
    // the substring `line-through`, so a regex here would fail against the correct code
    // and pass against nothing.
    expect(soldOut?.className.split(/\s+/)).not.toContain('line-through');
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
