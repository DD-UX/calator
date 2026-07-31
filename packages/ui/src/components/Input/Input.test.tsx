import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Input } from './Input.tsx';

describe('Input', () => {
  it('associates label with input via htmlFor and id', () => {
    render(<Input label="Email" />);

    const input = screen.getByLabelText('Email');
    expect(input).toBeInTheDocument();
  });

  it('renders with aria-label when no visible label', () => {
    render(<Input aria-label="Search destinations" placeholder="Search..." />);

    const input = screen.getByLabelText('Search destinations');
    expect(input).toBeInTheDocument();
  });

  it('wires error via aria-describedby and sets aria-invalid', () => {
    render(<Input label="Email" error="Invalid email" />);

    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Invalid email');
  });

  it('renders error message as role alert', () => {
    render(<Input label="Email" error="Invalid email" />);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Invalid email');
  });

  it('wires hint via aria-describedby when no error', () => {
    render(<Input label="Password" hint="Must be 8+ characters" />);

    const input = screen.getByLabelText('Password');
    expect(input).toHaveAccessibleDescription('Must be 8+ characters');
  });

  it('shows error instead of hint when both are present', () => {
    render(<Input label="Email" hint="Enter your email" error="Invalid email" />);

    expect(screen.getByRole('alert')).toHaveTextContent('Invalid email');
    expect(screen.queryByText('Enter your email')).not.toBeInTheDocument();
  });

  it('respects disabled prop', () => {
    render(<Input label="Email" disabled />);

    const input = screen.getByLabelText('Email');
    expect(input).toBeDisabled();
  });

  it('forwards native input props', () => {
    render(<Input label="Email" type="email" placeholder="Enter email" required />);

    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toHaveAttribute('placeholder', 'Enter email');
    expect(input).toBeRequired();
  });
});
