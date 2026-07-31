import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ThemeToggle } from './ThemeToggle.tsx';

describe('ThemeToggle', () => {
  it('renders a button with accessible label', () => {
    const handleChange = vi.fn();
    render(<ThemeToggle theme="classic" onThemeChange={handleChange} />);

    const button = screen.getByRole('button', { name: /switch to neon theme/i });
    expect(button).toBeInTheDocument();
  });

  it('calls onThemeChange with the opposite theme', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(<ThemeToggle theme="classic" onThemeChange={handleChange} />);

    const button = screen.getByRole('button');
    await user.click(button);

    expect(handleChange).toHaveBeenCalledWith('neon');
    expect(handleChange).toHaveBeenCalledTimes(1);
  });

  it('switches from neon to classic', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(<ThemeToggle theme="neon" onThemeChange={handleChange} />);

    const button = screen.getByRole('button', { name: /switch to classic theme/i });
    await user.click(button);

    expect(handleChange).toHaveBeenCalledWith('classic');
  });

  it('updates aria-label based on current theme', () => {
    const handleChange = vi.fn();
    const { rerender } = render(<ThemeToggle theme="classic" onThemeChange={handleChange} />);

    expect(screen.getByRole('button')).toHaveAccessibleName(/switch to neon theme/i);

    rerender(<ThemeToggle theme="neon" onThemeChange={handleChange} />);

    expect(screen.getByRole('button')).toHaveAccessibleName(/switch to classic theme/i);
  });

  it('renders as a button element', () => {
    const handleChange = vi.fn();
    render(<ThemeToggle theme="classic" onThemeChange={handleChange} />);

    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('type', 'button');
  });

  it('accepts custom className', () => {
    const handleChange = vi.fn();
    render(<ThemeToggle theme="classic" onThemeChange={handleChange} className="custom-class" />);

    const button = screen.getByRole('button');
    expect(button.className).toContain('custom-class');
  });
});
