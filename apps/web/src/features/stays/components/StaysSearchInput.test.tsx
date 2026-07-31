import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { StaysSearchInput } from './StaysSearchInput.tsx';

describe('StaysSearchInput', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('debounces the onSearch callback so rapid typing does not over-fetch', () => {
    // Why this matters: typing "Lisbon" should fire one search, not six.
    const onSearch = vi.fn();
    render(<StaysSearchInput value="" onSearch={onSearch} />);

    const input = screen.getByLabelText(/search stays/i);
    fireEvent.change(input, { target: { value: 'Lisbon' } });

    expect(onSearch).not.toHaveBeenCalled();

    vi.advanceTimersByTime(300);

    expect(onSearch).toHaveBeenCalledOnce();
    expect(onSearch).toHaveBeenCalledWith('Lisbon');
  });

  it('updates local state immediately on every keystroke', () => {
    // Why this matters: the input must feel responsive even though the search is delayed.
    const onSearch = vi.fn();
    render(<StaysSearchInput value="" onSearch={onSearch} />);

    const input = screen.getByLabelText(/search stays/i);
    fireEvent.change(input, { target: { value: 'L' } });

    expect(input).toHaveValue('L');
  });

  it('clears the input and calls onSearch with empty string when Clear is clicked', () => {
    // Why this matters: the Clear button must wipe the search.
    const onSearch = vi.fn();
    render(<StaysSearchInput value="Lisbon" onSearch={onSearch} />);

    fireEvent.click(screen.getByLabelText(/clear search/i));

    expect(screen.getByLabelText(/search stays/i)).toHaveValue('');
    expect(onSearch).toHaveBeenCalledWith('');
  });

  it('shows the Clear button only when the input has text', () => {
    // Why this matters: an empty search has nothing to clear.
    const { rerender } = render(<StaysSearchInput value="" onSearch={vi.fn()} />);

    expect(screen.queryByLabelText(/clear search/i)).not.toBeInTheDocument();

    rerender(<StaysSearchInput value="Lisbon" onSearch={vi.fn()} />);

    expect(screen.getByLabelText(/clear search/i)).toBeInTheDocument();
  });

  it('syncs local state when the value prop changes from outside', () => {
    // Why this matters: clicking "Clear all filters" on the page must also clear the
    // search input.
    const { rerender } = render(<StaysSearchInput value="Lisbon" onSearch={vi.fn()} />);

    rerender(<StaysSearchInput value="" onSearch={vi.fn()} />);

    expect(screen.getByLabelText(/search stays/i)).toHaveValue('');
  });

  it('cancels a pending search when Clear is clicked', () => {
    // Why this matters: clearing the search should not fire a stale debounced callback.
    const onSearch = vi.fn();
    render(<StaysSearchInput value="" onSearch={onSearch} />);

    fireEvent.change(screen.getByLabelText(/search stays/i), { target: { value: 'test' } });
    fireEvent.click(screen.getByLabelText(/clear search/i));

    vi.advanceTimersByTime(300);

    // onSearch was called once (by Clear with ''), not twice (by the debounced 'test').
    expect(onSearch).toHaveBeenCalledOnce();
    expect(onSearch).toHaveBeenCalledWith('');
  });
});
