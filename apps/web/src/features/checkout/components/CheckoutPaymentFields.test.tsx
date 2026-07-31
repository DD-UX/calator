import { render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { describe, expect, it } from 'vitest';

import { CheckoutPaymentFields } from './CheckoutPaymentFields.tsx';

// WHY: Ensures payment fields render with proper mock disclaimer and field labels.
describe('CheckoutPaymentFields', () => {
  function TestWrapper({ disabled = false }: { disabled?: boolean }) {
    const {
      register,
      formState: { errors },
    } = useForm<{
      cardNumber: string;
      cardExpiry: string;
      cardCvc: string;
    }>();

    return <CheckoutPaymentFields register={register} errors={errors} disabled={disabled} />;
  }

  it('renders the payment section heading', () => {
    render(<TestWrapper />);
    expect(screen.getByText('Payment')).toBeInTheDocument();
  });

  it('displays the mock disclaimer prominently', () => {
    render(<TestWrapper />);
    expect(screen.getByText('Demo payment · no card is charged')).toBeInTheDocument();
  });

  it('renders all three payment fields', () => {
    render(<TestWrapper />);
    expect(screen.getByLabelText('Card number')).toBeInTheDocument();
    expect(screen.getByLabelText('Expiry')).toBeInTheDocument();
    expect(screen.getByLabelText('CVC')).toBeInTheDocument();
  });

  it('shows the decline card hint', () => {
    render(<TestWrapper />);
    expect(screen.getByText(/4000 0000 0000 0002/)).toBeInTheDocument();
    expect(screen.getByText(/simulate a declined payment/)).toBeInTheDocument();
  });

  it('disables all fields when disabled prop is true', () => {
    render(<TestWrapper disabled />);
    expect(screen.getByLabelText('Card number')).toBeDisabled();
    expect(screen.getByLabelText('Expiry')).toBeDisabled();
    expect(screen.getByLabelText('CVC')).toBeDisabled();
  });
});
