import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MoneyText } from './MoneyText.tsx';

describe('MoneyText', () => {
  it('renders whole euros without phantom decimals', () => {
    render(<MoneyText cents={12_000} />);

    expect(screen.getByText('€120')).toBeInTheDocument();
  });

  it('shows the cents when there are any', () => {
    render(<MoneyText cents={12_050} />);

    expect(screen.getByText('€120.50')).toBeInTheDocument();
  });

  it('takes integer cents and never floating euros', () => {
    // The regression this guards: 0.1 + 0.2 !== 0.3, so a total assembled in euros is a
    // cent off in ways nobody can reproduce. 999_99 cents is €999.99 exactly, always.
    render(<MoneyText cents={99_999} />);

    expect(screen.getByText('€999.99')).toBeInTheDocument();
  });

  it('appends the unit as its own element, so "€120 / night" is one sentence', () => {
    const { container } = render(<MoneyText cents={12_000} per="night" />);

    expect(container.textContent).toBe('€120 / night');
  });

  it('merges the caller className rather than replacing it', () => {
    const { container } = render(<MoneyText cents={100} className="text-lg" />);

    expect(container.firstElementChild).toHaveClass('text-lg');
  });
});
