import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ConfirmationSummaryRow } from './ConfirmationSummaryRow.tsx';

describe('ConfirmationSummaryRow', () => {
  it('displays the label and value', () => {
    // WHY: The row's whole job is to show a key-value pair. Both must be visible.
    render(<ConfirmationSummaryRow label="Check-in" value="Fri, 1 August 2026" />);

    expect(screen.getByText('Check-in')).toBeInTheDocument();
    expect(screen.getByText('Fri, 1 August 2026')).toBeInTheDocument();
  });

  it('accepts a ReactNode as the value, not just a string', () => {
    // WHY: Price rows render MoneyText components, not raw strings. The value must accept
    // any valid React node, or the component cannot compose.
    render(
      <ConfirmationSummaryRow label="Total" value={<span className="font-bold">€120</span>} />,
    );

    expect(screen.getByText('Total')).toBeInTheDocument();
    const valueElement = screen.getByText('€120');
    expect(valueElement).toBeInTheDocument();
    expect(valueElement).toHaveClass('font-bold');
  });

  it('applies custom className to the label', () => {
    // WHY: The "Total charged" row is semibold to distinguish it from the line items above.
    // Custom styling must work.
    render(<ConfirmationSummaryRow label="Total" value="€120" labelClassName="font-semibold" />);

    const label = screen.getByText('Total');
    expect(label).toHaveClass('font-semibold');
  });
});
