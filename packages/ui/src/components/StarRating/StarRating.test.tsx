import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { StarRating } from './StarRating.tsx';

describe('StarRating', () => {
  describe('read-only mode', () => {
    it('renders with accessible label for integer value', () => {
      render(<StarRating value={4} />);
      const display = screen.getByRole('img', { name: /rated 4.0 out of 5/i });
      expect(display).toBeInTheDocument();
    });

    it('renders with accessible label for decimal value', () => {
      render(<StarRating value={4.3} />);
      const display = screen.getByRole('img', { name: /rated 4.3 out of 5.*average/i });
      expect(display).toBeInTheDocument();
    });

    it('uses custom label when provided', () => {
      render(<StarRating value={4.5} label="Hotel rating" />);
      const display = screen.getByRole('img', { name: 'Hotel rating' });
      expect(display).toBeInTheDocument();
    });

    it('renders 5 stars', () => {
      const { container } = render(<StarRating value={3} />);
      const stars = container.querySelectorAll('svg');
      expect(stars.length).toBeGreaterThanOrEqual(5);
    });
  });

  describe('interactive mode', () => {
    it('renders as a radio group with label', () => {
      const handleChange = vi.fn();
      render(<StarRating label="Rate your stay" onChange={handleChange} />);

      expect(screen.getByRole('group', { name: 'Rate your stay' })).toBeInTheDocument();
      expect(screen.getByText('Rate your stay')).toBeInTheDocument();
    });

    it('emits only integers 1-5', async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn();

      render(<StarRating label="Rate" onChange={handleChange} />);

      await user.click(screen.getByRole('radio', { name: '3 stars' }));

      expect(handleChange).toHaveBeenCalledWith(3);
      expect(handleChange).toHaveBeenCalledTimes(1);
    });

    it('never emits a decimal', async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn();

      render(<StarRating label="Rate" onChange={handleChange} />);

      // The singular is not cosmetic — "1 stars" is the kind of thing that ships.
      await user.click(screen.getByRole('radio', { name: '1 star' }));
      expect(handleChange).toHaveBeenCalledWith(1);

      await user.click(screen.getByRole('radio', { name: '5 stars' }));
      expect(handleChange).toHaveBeenCalledWith(5);

      const calls = handleChange.mock.calls;
      calls.forEach((call) => {
        expect(Number.isInteger(call[0])).toBe(true);
        expect(call[0]).toBeGreaterThanOrEqual(1);
        expect(call[0]).toBeLessThanOrEqual(5);
      });
    });

    it('marks the selected rating as checked', () => {
      const handleChange = vi.fn();
      render(<StarRating label="Rate" value={3} onChange={handleChange} />);

      const radios = screen.getAllByRole('radio') as HTMLInputElement[];
      expect(radios[2]?.checked).toBe(true);
      expect(radios[0]?.checked).toBe(false);
      expect(radios[4]?.checked).toBe(false);
    });

    it('renders 5 radio inputs', () => {
      const handleChange = vi.fn();
      render(<StarRating label="Rate" onChange={handleChange} />);

      const radios = screen.getAllByRole('radio');
      expect(radios).toHaveLength(5);
    });
  });
});
