import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { StaysFilterSheet } from './StaysFilterSheet.tsx';

describe('StaysFilterSheet', () => {
  const defaultFilters = {
    type: undefined,
    city: undefined,
    minPrice: undefined,
    maxPrice: undefined,
    guests: undefined,
  };

  it('initializes draft state from the applied filters', () => {
    // Why this matters: opening the panel must show what is currently applied.
    render(
      <StaysFilterSheet
        filters={{ ...defaultFilters, city: 'Lisbon', guests: 2 }}
        onApply={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    // Desktop panel is always rendered (hidden via CSS at mobile widths).
    const desktopPanel = screen.getAllByLabelText(/city/i)[0];
    expect(desktopPanel).toHaveValue('Lisbon');

    const guestsInput = screen.getAllByLabelText(/guests/i)[0];
    expect(guestsInput).toHaveValue(2);
  });

  it('does not call onApply until Apply is pressed', async () => {
    // Why this matters: draft edits must stay local until explicitly applied.
    const onApply = vi.fn();
    render(<StaysFilterSheet filters={defaultFilters} onApply={onApply} onClear={vi.fn()} />);

    const cityInput = screen.getAllByLabelText(/city/i)[0];
    if (!cityInput) throw new Error('City input not found');
    await userEvent.type(cityInput, 'Porto');

    expect(onApply).not.toHaveBeenCalled();
  });

  it('calls onApply with the draft values when Apply is pressed', async () => {
    // Why this matters: Apply must push draft state into the URL.
    const onApply = vi.fn();
    render(<StaysFilterSheet filters={defaultFilters} onApply={onApply} onClear={vi.fn()} />);

    const cityInput = screen.getAllByLabelText(/city/i)[0];
    const guestsInput = screen.getAllByLabelText(/guests/i)[0];
    const applyButton = screen.getAllByRole('button', { name: /apply/i })[0];
    if (!cityInput || !guestsInput || !applyButton) throw new Error('Elements not found');

    await userEvent.type(cityInput, 'Porto');
    await userEvent.type(guestsInput, '3');
    await userEvent.click(applyButton);

    expect(onApply).toHaveBeenCalledWith({
      type: undefined,
      city: 'Porto',
      minPrice: undefined,
      maxPrice: undefined,
      guests: 3,
    });
  });

  it('calls onClear and resets draft state when Clear is pressed', async () => {
    // Why this matters: Clear all must wipe both draft and applied filters.
    const onClear = vi.fn();
    render(
      <StaysFilterSheet
        filters={{ ...defaultFilters, city: 'Lisbon' }}
        onApply={vi.fn()}
        onClear={onClear}
      />,
    );

    const clearButton = screen.getAllByRole('button', { name: /clear/i })[0];
    if (!clearButton) throw new Error('Clear button not found');
    await userEvent.click(clearButton);

    expect(onClear).toHaveBeenCalled();

    // Draft should be empty after clear.
    const cityInput = screen.getAllByLabelText(/city/i)[0];
    if (!cityInput) throw new Error('City input not found');
    expect(cityInput).toHaveValue('');
  });

  it('renders a mobile Sheet and a desktop inline panel', () => {
    // Why this matters: responsive layout — Sheet behind a trigger on mobile, inline
    // panel from lg up.
    render(<StaysFilterSheet filters={defaultFilters} onApply={vi.fn()} onClear={vi.fn()} />);

    // Mobile trigger (visible at mobile widths only via CSS).
    expect(screen.getByRole('button', { name: /filters/i })).toBeInTheDocument();

    // Desktop panel heading.
    const headings = screen.getAllByRole('heading', { name: /filters/i });
    expect(headings.length).toBeGreaterThan(0);
  });

  it('converts the euros in the box to the cents the API compares against', async () => {
    /*
     * Why this matters: the box is labelled "Price per night (€)" and the API compares
     * `minPrice`/`maxPrice` against `nightly_price_cents`. This assertion used to expect
     * `minPrice: 50` — it faithfully described a component that shipped the typed number
     * untouched, which is how a €50–€150 search became a 50–150 CENT search and returned
     * nothing. A test that agrees with the bug is worse than no test, so the unit is the
     * assertion now.
     */
    const onApply = vi.fn();
    render(<StaysFilterSheet filters={defaultFilters} onApply={onApply} onClear={vi.fn()} />);

    const minPriceInput = screen.getAllByLabelText(/minimum price/i)[0];
    const maxPriceInput = screen.getAllByLabelText(/maximum price/i)[0];
    const applyButton = screen.getAllByRole('button', { name: /apply/i })[0];
    if (!minPriceInput || !maxPriceInput || !applyButton) throw new Error('Elements not found');

    await userEvent.type(minPriceInput, '50');
    await userEvent.type(maxPriceInput, '150');
    await userEvent.click(applyButton);

    expect(onApply).toHaveBeenCalledWith({
      type: undefined,
      city: undefined,
      minPrice: 5000,
      maxPrice: 15000,
      guests: undefined,
    });
  });

  it('shows applied cents back as euros in the box', async () => {
    // The other half of the same boundary: a shared `?minPrice=5000` URL has to open the
    // panel showing "50", not "5000", or the filter reads as ten times what it applied.
    render(
      <StaysFilterSheet
        filters={{ ...defaultFilters, minPrice: 5000, maxPrice: 15000 }}
        onApply={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    expect(screen.getAllByLabelText(/minimum price/i)[0]).toHaveValue(50);
    expect(screen.getAllByLabelText(/maximum price/i)[0]).toHaveValue(150);
  });

  it('clears the boxes when the applied filters are cleared from outside the panel', () => {
    /*
     * THE REGRESSION, PINNED. The empty state's "Clear all filters" button calls the
     * page's clear handler directly — it never touches this component's own Clear. The
     * URL emptied, the results reset, and the desktop panel went on showing "Lisbon" as
     * though it were still applied, because `useState` reads its initial value once and
     * the only resync was wired to the sheet opening (which the always-visible desktop
     * panel never does).
     */
    const { rerender } = render(
      <StaysFilterSheet
        filters={{ ...defaultFilters, city: 'Lisbon', minPrice: 5000, guests: 2 }}
        onApply={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    expect(screen.getAllByLabelText(/city/i)[0]).toHaveValue('Lisbon');

    rerender(<StaysFilterSheet filters={defaultFilters} onApply={vi.fn()} onClear={vi.fn()} />);

    expect(screen.getAllByLabelText(/city/i)[0]).toHaveValue('');
    expect(screen.getAllByLabelText(/minimum price/i)[0]).toHaveValue(null);
    expect(screen.getAllByLabelText(/guests/i)[0]).toHaveValue(null);
  });

  it('shows newly applied filters that arrived from the URL', () => {
    // The same resync in the other direction: back/forward navigation rewrites the query
    // without the panel being touched, and the panel has to follow.
    const { rerender } = render(
      <StaysFilterSheet filters={defaultFilters} onApply={vi.fn()} onClear={vi.fn()} />,
    );

    rerender(
      <StaysFilterSheet
        filters={{ ...defaultFilters, city: 'Porto', maxPrice: 15000 }}
        onApply={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    expect(screen.getAllByLabelText(/city/i)[0]).toHaveValue('Porto');
    expect(screen.getAllByLabelText(/maximum price/i)[0]).toHaveValue(150);
  });

  it('keeps an unapplied edit while the applied filters stand still', async () => {
    /*
     * The guard against overcorrecting: `filters` is a fresh object on every render, so a
     * resync keyed on identity would fire constantly and eat a word as it was being typed.
     * The comparison is over values, and equal values mean leave the draft alone.
     */
    const { rerender } = render(
      <StaysFilterSheet filters={defaultFilters} onApply={vi.fn()} onClear={vi.fn()} />,
    );

    const cityInput = screen.getAllByLabelText(/city/i)[0];
    if (!cityInput) throw new Error('City input not found');
    await userEvent.type(cityInput, 'Porto');

    // A re-render for an unrelated reason — same applied filters, brand new object.
    rerender(
      <StaysFilterSheet filters={{ ...defaultFilters }} onApply={vi.fn()} onClear={vi.fn()} />,
    );

    expect(screen.getAllByLabelText(/city/i)[0]).toHaveValue('Porto');
  });

  it('passes undefined for empty fields instead of empty strings', async () => {
    // Why this matters: the schema coerces empty strings to 0, not undefined — an
    // explicit undefined means "not filtering by this field".
    const onApply = vi.fn();
    render(<StaysFilterSheet filters={defaultFilters} onApply={onApply} onClear={vi.fn()} />);

    const applyButton = screen.getAllByRole('button', { name: /apply/i })[0];
    if (!applyButton) throw new Error('Apply button not found');
    await userEvent.click(applyButton);

    expect(onApply).toHaveBeenCalledWith({
      type: undefined,
      city: undefined,
      minPrice: undefined,
      maxPrice: undefined,
      guests: undefined,
    });
  });
});
