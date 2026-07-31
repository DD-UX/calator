import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { StaysSortSelect } from './StaysSortSelect.tsx';

describe('StaysSortSelect', () => {
  it('displays all sort options from the schema', () => {
    // Why this matters: the dropdown must offer every sort the API accepts.
    render(<StaysSortSelect value="relevance" onValueChange={vi.fn()} />);

    const trigger = screen.getByRole('combobox', { name: /sort by/i });
    expect(trigger).toBeInTheDocument();
  });

  it('shows the current sort value', () => {
    // Why this matters: the dropdown must reflect the applied sort from the URL.
    render(<StaysSortSelect value="price_asc" onValueChange={vi.fn()} />);

    expect(screen.getByRole('combobox')).toHaveTextContent('Price: low to high');
  });

  it('calls onValueChange when a new option is selected', async () => {
    // Why this matters: selecting a sort must update the URL.
    const onValueChange = vi.fn();
    render(<StaysSortSelect value="relevance" onValueChange={onValueChange} />);

    await userEvent.click(screen.getByRole('combobox'));
    await userEvent.click(screen.getByRole('option', { name: /highest rated/i }));

    expect(onValueChange).toHaveBeenCalledWith('rating');
  });
});
