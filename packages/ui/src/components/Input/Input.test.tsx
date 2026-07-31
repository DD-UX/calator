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

  /**
   * REGRESSION: two fields side by side blew a 375px viewport open by 104px.
   *
   * The wrapper — not the `<input>` — is what a parent's flex row lays out, and a flex
   * child defaults to `min-width: auto`, which floors it at the input's intrinsic width
   * (20 characters, ~203px). jsdom computes no layout, so this cannot be caught by
   * measuring; the shrink contract lives in the class list, so that is what is asserted.
   */
  it('lets its wrapper shrink inside a flex row, so two fields fit a narrow viewport', () => {
    render(<Input label="Expiry" />);

    const wrapper = screen.getByLabelText('Expiry').parentElement;

    // `min-w-0` defeats the `min-width: auto` floor; `w-full` gives sibling fields an
    // identical flex basis so they shrink to equal halves rather than to their content.
    expect(wrapper).toHaveClass('min-w-0');
    expect(wrapper).toHaveClass('w-full');
  });

  it('stretches the control to the width its wrapper was given', () => {
    // Without this the control keeps its intrinsic 20-character size and floats inside a
    // correctly sized box — the field looks broken at every width but the narrowest.
    render(<Input label="Email" />);

    expect(screen.getByLabelText('Email')).toHaveClass('w-full');
  });

  it('merges consumer classes onto the control, where visual overrides belong', () => {
    // The search field pads for its leading icon and trailing clear button this way.
    render(<Input aria-label="Search" className="pl-10" />);

    const input = screen.getByLabelText('Search');
    expect(input).toHaveClass('pl-10');
    expect(input).toHaveClass('w-full');
  });
});
