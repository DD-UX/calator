import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { todayIso } from '@calator/schemas/date-range';

import { EMPTY_DRAFT } from '../helpers/filter-draft.helpers.ts';
import { StaysFilterFields } from './StaysFilterFields.tsx';

const BASE = {
  draft: EMPTY_DRAFT,
  onFieldChange: vi.fn(),
  onRangeChange: vi.fn(),
};

/**
 * react-day-picker v10 puts the day's ISO date on the `<td>` as `data-day`, and marks a
 * blocked cell with `data-disabled`. Reading the DOM that way means these assertions do
 * not depend on the locale the accessible name is formatted in.
 */
function cells() {
  return Array.from(document.querySelectorAll<HTMLTableCellElement>('td[data-day]'));
}

describe('StaysFilterFields', () => {
  it('renders every control the panel owns, calendar included', () => {
    // Why this matters: these fields used to be written out twice — once per mount — so
    // the file existing at all is the fix. This is the single copy both frames render.
    render(<StaysFilterFields {...BASE} />);

    expect(screen.getByLabelText(/city/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/minimum price/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/maximum price/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/guests/i)).toBeInTheDocument();
    expect(screen.getByRole('grid')).toBeInTheDocument();
  });

  it('reports a chosen day upward as an ISO date, not a Date', async () => {
    // Why this matters: the draft, the URL and `/api/stays` all speak `YYYY-MM-DD`. A
    // `Date` crossing this boundary would be serialized by whoever received it, and
    // `toISOString()` in a negative-offset timezone reports yesterday.
    const onRangeChange = vi.fn();
    render(<StaysFilterFields {...BASE} onRangeChange={onRangeChange} />);

    const day = document.querySelector('td[data-day] button:not([disabled])');
    expect(day).not.toBeNull();
    await userEvent.click(day as HTMLElement);

    expect(onRangeChange).toHaveBeenCalledOnce();
    expect(onRangeChange.mock.calls[0]?.[0].checkIn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('leaves today open', () => {
    /*
     * THE TIMEZONE REGRESSION, PINNED. The cutoff is built with `toLocalDate(todayIso())`
     * because the picker compares against local-midnight days. Built with
     * `new Date(iso)` — UTC midnight, which is the previous evening anywhere west of
     * Greenwich — this calendar disabled today and offered yesterday instead.
     */
    render(<StaysFilterFields {...BASE} />);

    const todayCell = cells().find((cell) => cell.dataset.day === todayIso());

    expect(todayCell).toBeDefined();
    expect(todayCell).not.toHaveAttribute('data-disabled');
  });

  it('closes the past', async () => {
    // Stepped back a month rather than trusting the current grid to carry leading days
    // from the previous one — it does not when the 1st falls on the week start, and a
    // test that only fails in one month out of seven is worse than no test.
    render(<StaysFilterFields {...BASE} />);

    await userEvent.click(screen.getByRole('button', { name: /previous month/i }));

    const past = cells().filter((cell) => (cell.dataset.day ?? '') < todayIso());

    expect(past.length).toBeGreaterThan(0);
    for (const cell of past) expect(cell).toHaveAttribute('data-disabled');
  });

  it('leaves every future day open, because no single stay owns this calendar', async () => {
    // Why this matters: the details page can grey out one stay's booked nights; this
    // panel is filtering two dozen at once, and a night taken at half of them is free at
    // the other half. Disabling it would hide the very results the search exists to find.
    render(<StaysFilterFields {...BASE} />);

    await userEvent.click(screen.getByRole('button', { name: /next month/i }));

    const future = cells().filter((cell) => (cell.dataset.day ?? '') > todayIso());

    expect(future.length).toBeGreaterThan(0);
    for (const cell of future) expect(cell).not.toHaveAttribute('data-disabled');
  });

  it('marks an applied range as selected', () => {
    render(
      <StaysFilterFields
        {...BASE}
        draft={{ ...EMPTY_DRAFT, checkIn: '2099-06-10', checkOut: '2099-06-13' }}
      />,
    );

    const selected = cells().filter((cell) => cell.dataset.selected === 'true');

    // Four days marked, both ends included — the half-open range is the API's arithmetic,
    // not the grid's: a traveller picks the day they leave, they do not pay for it.
    expect(selected.map((cell) => cell.dataset.day)).toEqual([
      '2099-06-10',
      '2099-06-11',
      '2099-06-12',
      '2099-06-13',
    ]);
  });

  it('offers "Clear dates" only once both ends are chosen', () => {
    // Why this matters: a button that undoes a range nobody picked is noise, and one that
    // appears mid-pick would sit next to a selection the traveller is still making.
    const { rerender } = render(<StaysFilterFields {...BASE} />);
    expect(screen.queryByRole('button', { name: /clear dates/i })).not.toBeInTheDocument();

    rerender(<StaysFilterFields {...BASE} draft={{ ...EMPTY_DRAFT, checkIn: '2099-06-10' }} />);
    expect(screen.queryByRole('button', { name: /clear dates/i })).not.toBeInTheDocument();

    rerender(
      <StaysFilterFields
        {...BASE}
        draft={{ ...EMPTY_DRAFT, checkIn: '2099-06-10', checkOut: '2099-06-13' }}
      />,
    );
    expect(screen.getByRole('button', { name: /clear dates/i })).toBeInTheDocument();
  });

  it('empties both ends when "Clear dates" is pressed', async () => {
    // Both, in one call: the parent holds one draft, and clearing one end while leaving
    // the other would leave behind the half-range the endpoint ignores.
    const onRangeChange = vi.fn();
    render(
      <StaysFilterFields
        {...BASE}
        draft={{ ...EMPTY_DRAFT, checkIn: '2099-06-10', checkOut: '2099-06-13' }}
        onRangeChange={onRangeChange}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: /clear dates/i }));

    expect(onRangeChange).toHaveBeenCalledWith({ checkIn: '', checkOut: '' });
  });

  it('says out loud that half a range filters nothing', () => {
    /*
     * Why this matters: `/api/stays` narrows by availability only when it has BOTH ends —
     * probed with a lone `checkIn` it returns every stay. Without this line a traveller
     * clicks one day, presses Apply, watches the count not move, and has no way to know
     * why. The hint is the difference between a constraint and a bug.
     */
    const { rerender } = render(
      <StaysFilterFields {...BASE} draft={{ ...EMPTY_DRAFT, checkIn: '2099-06-10' }} />,
    );
    expect(screen.getByText(/pick both dates/i)).toBeInTheDocument();

    rerender(<StaysFilterFields {...BASE} draft={{ ...EMPTY_DRAFT, checkOut: '2099-06-13' }} />);
    expect(screen.getByText(/pick both dates/i)).toBeInTheDocument();
  });

  it('stays quiet when the range is whole, and when there is none at all', () => {
    const { rerender } = render(<StaysFilterFields {...BASE} />);
    expect(screen.queryByText(/pick both dates/i)).not.toBeInTheDocument();

    rerender(
      <StaysFilterFields
        {...BASE}
        draft={{ ...EMPTY_DRAFT, checkIn: '2099-06-10', checkOut: '2099-06-13' }}
      />,
    );
    expect(screen.queryByText(/pick both dates/i)).not.toBeInTheDocument();
  });

  it('reports a typed field upward by name', async () => {
    // Fully controlled: it holds no draft of its own, because the draft is what Apply
    // sends and what a resync from the URL replaces.
    const onFieldChange = vi.fn();
    render(<StaysFilterFields {...BASE} onFieldChange={onFieldChange} />);

    await userEvent.type(screen.getByLabelText(/city/i), 'P');

    expect(onFieldChange).toHaveBeenCalledWith('city', 'P');
  });
});
