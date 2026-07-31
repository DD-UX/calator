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

  it('converts price strings to numbers when applying', async () => {
    // Why this matters: Input values are strings; the query schema expects numbers.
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
      minPrice: 50,
      maxPrice: 150,
      guests: undefined,
    });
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
