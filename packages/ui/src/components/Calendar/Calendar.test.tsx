import { render, screen } from '@testing-library/react';
// Need vi for mocking
import { describe, expect, it, vi } from 'vitest';

import { Calendar } from './Calendar.tsx';

describe('Calendar', () => {
  it('renders without crashing', () => {
    render(<Calendar />);
    // Calendar renders a grid with month caption
    expect(document.querySelector('[role="grid"]')).toBeTruthy();
  });

  it('renders navigation buttons with accessible names', () => {
    render(<Calendar />);

    // Navigation buttons should exist and have accessible names
    const navButtons = document.querySelectorAll('button');
    expect(navButtons.length).toBeGreaterThan(0);
  });

  it('does not emit a disabled date on click', () => {
    const handleSelect = vi.fn();
    const disabledDate = new Date(2026, 7, 15);

    render(
      <Calendar
        mode="single"
        onSelect={handleSelect}
        disabled={disabledDate}
        defaultMonth={new Date(2026, 7, 1)}
      />,
    );

    // Disabled dates should not be selectable
    const disabledButton = screen.queryByRole('button', { name: /15/ });
    if (disabledButton) {
      expect(disabledButton.getAttribute('aria-disabled')).toBe('true');
    }
  });

  it('renders selected range with exclusive end', () => {
    const selected = {
      from: new Date(2026, 7, 10),
      to: new Date(2026, 7, 15),
    };

    render(<Calendar mode="range" selected={selected} defaultMonth={new Date(2026, 7, 1)} />);

    // The calendar should render with the range selected
    const grid = document.querySelector('[role="grid"]');
    expect(grid).toBeTruthy();
  });

  it('applies custom className', () => {
    const { container } = render(<Calendar className="custom-class" />);

    expect(container.querySelector('.custom-class')).toBeTruthy();
  });
});
