import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Textarea } from './Textarea.tsx';

describe('Textarea', () => {
  it('renders with label', () => {
    render(<Textarea label="Bio" />);
    expect(screen.getByLabelText('Bio')).toBeInTheDocument();
  });

  it('renders with aria-label when label prop is omitted', () => {
    render(<Textarea aria-label="Hidden label" />);
    const textarea = screen.getByRole('textbox', { name: 'Hidden label' });
    expect(textarea).toBeInTheDocument();
  });

  it('renders with placeholder', () => {
    render(<Textarea label="Bio" placeholder="Tell us about yourself..." />);
    expect(screen.getByPlaceholderText('Tell us about yourself...')).toBeInTheDocument();
  });

  it('sets aria-invalid and wires error via aria-describedby', () => {
    render(<Textarea label="Bio" error="This field is required" />);
    const textarea = screen.getByRole('textbox');

    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toHaveAttribute('aria-describedby');

    const errorId = textarea.getAttribute('aria-describedby');
    const errorElement = errorId ? document.getElementById(errorId) : null;
    expect(errorElement).toHaveTextContent('This field is required');
    expect(errorElement).toHaveAttribute('role', 'alert');
  });

  it('wires hint via aria-describedby', () => {
    render(<Textarea label="Bio" hint="Max 500 characters" />);
    const textarea = screen.getByRole('textbox');

    expect(textarea).toHaveAttribute('aria-describedby');

    const hintId = textarea.getAttribute('aria-describedby');
    const hintElement = hintId ? document.getElementById(hintId) : null;
    expect(hintElement).toHaveTextContent('Max 500 characters');
  });

  it('shows error instead of hint when both are provided', () => {
    render(<Textarea label="Bio" error="This field is required" hint="Max 500 characters" />);

    expect(screen.getByText('This field is required')).toBeInTheDocument();
    expect(screen.queryByText('Max 500 characters')).not.toBeInTheDocument();
  });

  it('respects disabled prop', () => {
    render(<Textarea label="Bio" disabled />);
    expect(screen.getByRole('textbox')).toBeDisabled();
  });

  it('respects rows prop', () => {
    render(<Textarea label="Bio" rows={8} />);
    expect(screen.getByRole('textbox')).toHaveAttribute('rows', '8');
  });

  it('defaults to 4 rows', () => {
    render(<Textarea label="Bio" />);
    expect(screen.getByRole('textbox')).toHaveAttribute('rows', '4');
  });

  it('applies custom className', () => {
    render(<Textarea label="Bio" className="custom-class" />);
    expect(screen.getByRole('textbox')).toHaveClass('custom-class');
  });
});
