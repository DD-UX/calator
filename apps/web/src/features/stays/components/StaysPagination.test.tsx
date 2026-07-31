import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { StaysPagination } from './StaysPagination.tsx';

describe('StaysPagination', () => {
  it('announces the current range and total to screen readers', () => {
    // Why this matters: a blind user paging through results needs to know where they are.
    render(<StaysPagination page={2} pageSize={12} total={42} onPageChange={vi.fn()} />);

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Showing 13–24 of 42 stays');
  });

  it('says "stay" once and "stays" otherwise', () => {
    const { rerender } = render(
      <StaysPagination page={1} pageSize={12} total={1} onPageChange={vi.fn()} />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('1 stay');

    rerender(<StaysPagination page={1} pageSize={12} total={2} onPageChange={vi.fn()} />);
    expect(screen.getByRole('status')).toHaveTextContent('2 stays');
  });

  it('disables Prev when on the first page', () => {
    // Why this matters: a disabled Prev signals the start of the list.
    render(<StaysPagination page={1} pageSize={12} total={42} onPageChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();
  });

  it('disables Next when on the last page', () => {
    // Why this matters: a disabled Next signals the end of the list.
    render(<StaysPagination page={4} pageSize={12} total={42} onPageChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: /next/i })).toBeDisabled();
  });

  it('calls onPageChange with page - 1 when Prev is clicked', async () => {
    // Why this matters: Prev must actually page backward.
    const onPageChange = vi.fn();
    render(<StaysPagination page={3} pageSize={12} total={42} onPageChange={onPageChange} />);

    await userEvent.click(screen.getByRole('button', { name: /previous/i }));

    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('calls onPageChange with page + 1 when Next is clicked', async () => {
    // Why this matters: Next must actually page forward.
    const onPageChange = vi.fn();
    render(<StaysPagination page={1} pageSize={12} total={42} onPageChange={onPageChange} />);

    await userEvent.click(screen.getByRole('button', { name: /next/i }));

    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('renders nothing when total is 0', () => {
    // Why this matters: an empty result set has no pagination.
    const { container } = render(
      <StaysPagination page={1} pageSize={12} total={0} onPageChange={vi.fn()} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('computes the last page correctly when total is not a multiple of pageSize', () => {
    // Why this matters: 42 stays ÷ 12 per page = 4 pages, and the 4th shows items 37–42.
    render(<StaysPagination page={4} pageSize={12} total={42} onPageChange={vi.fn()} />);

    expect(screen.getByRole('status')).toHaveTextContent('Showing 37–42 of 42 stays');
    expect(screen.getByRole('button', { name: /next/i })).toBeDisabled();
  });

  it('gives both page buttons a thumb-sized target', () => {
    // Asserted as a class because jsdom has no layout engine — `getBoundingClientRect`
    // answers 0×0 here, so the only observable form of "40px tall" is the token that
    // produces it. A real browser measured these at 32px before the change, which is
    // under every touch guideline there is; a phone is the viewport that pages most.
    render(<StaysPagination page={2} pageSize={12} total={42} onPageChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: /previous/i })).toHaveClass('h-10');
    expect(screen.getByRole('button', { name: /next/i })).toHaveClass('h-10');
  });
});
