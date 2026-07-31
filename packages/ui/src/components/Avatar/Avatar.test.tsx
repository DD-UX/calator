import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Avatar } from './Avatar.tsx';

describe('Avatar', () => {
  it('renders initials fallback immediately when no src provided', () => {
    render(<Avatar name="Maya Santos" />);
    expect(screen.getByText('MS')).toBeInTheDocument();
  });

  it('renders initials for single-word names', () => {
    render(<Avatar name="Maya" />);
    expect(screen.getByText('M')).toBeInTheDocument();
  });

  it('renders empty fallback for empty names without crashing', () => {
    const { container } = render(<Avatar name="" />);
    // The component renders without crashing, even with empty name
    expect(container.querySelector('span')).toBeInTheDocument();
  });

  it('renders initials fallback when image fails or is loading', () => {
    // In jsdom, images don't actually load, so the fallback is always shown
    render(<Avatar name="Maya Santos" src="https://example.com/avatar.jpg" />);
    expect(screen.getByText('MS')).toBeInTheDocument();
  });

  it('accepts src and alt props without crashing', () => {
    const validSrc =
      'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    const { container } = render(<Avatar name="Maya Santos" src={validSrc} alt="Maya's avatar" />);

    // The component renders successfully (image behavior is tested visually via Storybook)
    expect(container.querySelector('span')).toBeInTheDocument();
  });

  it('renders all size variants', () => {
    const { rerender } = render(<Avatar name="Maya Santos" size="sm" />);
    let root = screen.getByText('MS').parentElement;
    expect(root?.className).toContain('h-8');

    rerender(<Avatar name="Maya Santos" size="md" />);
    root = screen.getByText('MS').parentElement;
    expect(root?.className).toContain('h-10');

    rerender(<Avatar name="Maya Santos" size="lg" />);
    root = screen.getByText('MS').parentElement;
    expect(root?.className).toContain('h-12');
  });

  it('applies gold ring when ring prop is true', () => {
    render(<Avatar name="Maya Santos" ring />);
    const root = screen.getByText('MS').parentElement;
    expect(root?.className).toContain('ring-gold');
    expect(root?.className).toContain('ring-2');
  });

  it('does not apply ring by default', () => {
    render(<Avatar name="Maya Santos" />);
    const root = screen.getByText('MS').parentElement;
    expect(root?.className).not.toContain('ring-gold');
  });
});
