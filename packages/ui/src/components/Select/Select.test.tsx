import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Select } from './Select.tsx';

const OPTIONS = [
  { value: 'a', label: 'Option A' },
  { value: 'b', label: 'Option B' },
  { value: 'c', label: 'Option C' },
];

describe('Select', () => {
  it('associates label with select trigger', () => {
    render(<Select label="Sort by" options={OPTIONS} />);

    const trigger = screen.getByLabelText('Sort by');
    expect(trigger).toBeInTheDocument();
  });

  it('renders with aria-label when no visible label', () => {
    render(<Select aria-label="Filter options" options={OPTIONS} />);

    const trigger = screen.getByLabelText('Filter options');
    expect(trigger).toBeInTheDocument();
  });

  it('shows placeholder when no value selected', () => {
    render(<Select label="Sort by" options={OPTIONS} placeholder="Select..." />);

    expect(screen.getByText('Select...')).toBeInTheDocument();
  });

  it('calls onValueChange when an option is selected', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(<Select label="Sort by" options={OPTIONS} onValueChange={handleChange} />);

    const trigger = screen.getByLabelText('Sort by');
    await user.click(trigger);

    const optionB = screen.getByText('Option B');
    await user.click(optionB);

    expect(handleChange).toHaveBeenCalledWith('b');
  });

  it('respects disabled prop', () => {
    render(<Select label="Sort by" options={OPTIONS} disabled />);

    const trigger = screen.getByLabelText('Sort by');
    expect(trigger).toHaveAttribute('data-disabled');
  });

  it('displays selected value', () => {
    render(<Select label="Sort by" options={OPTIONS} value="b" />);

    expect(screen.getByText('Option B')).toBeInTheDocument();
  });

  it('renders disabled options', async () => {
    const user = userEvent.setup();
    const optionsWithDisabled = [
      { value: 'a', label: 'Option A' },
      { value: 'b', label: 'Option B', disabled: true },
    ];

    render(<Select label="Sort by" options={optionsWithDisabled} />);

    const trigger = screen.getByLabelText('Sort by');
    await user.click(trigger);

    // Queried by ROLE, not by text: `getByText` returns the <span> Radix uses as the
    // item's accessible-name target, and the disabled state lives on the item element
    // that wraps it. Asserting on the span is how a passing test can coexist with an
    // option that is not actually disabled.
    const optionB = screen.getByRole('option', { name: 'Option B' });
    expect(optionB).toHaveAttribute('data-disabled');
    // The attribute is our styling hook; `aria-disabled` is what a screen reader reads.
    // Both matter, and only one of them is visible in the DOM inspector.
    expect(optionB).toHaveAttribute('aria-disabled', 'true');
  });
});
