import type { UseFormRegister } from 'react-hook-form';

import { FlexItem } from '@calator/ui/components/FlexItem';
import { Input } from '@calator/ui/components/Input';

/**
 * Mock payment fields — card number, expiry, CVC.
 *
 * Framed OUT LOUD as a demo ("Demo payment · no card is charged"). These fields do not
 * appear in `CreateBookingInputSchema` — the API receives `{ payment: { mock: true } }`
 * only, never card details. The form validates these locally for completeness, but the
 * server never sees them (AGENTS.md: mocks are framed as mocks, never dressed up as real).
 */

interface CheckoutPaymentFieldsFormData {
  cardNumber: string;
  cardExpiry: string;
  cardCvc: string;
}

export interface CheckoutPaymentFieldsProps {
  register: UseFormRegister<CheckoutPaymentFieldsFormData>;
  errors: Partial<Record<keyof CheckoutPaymentFieldsFormData, { message?: string }>>;
  disabled: boolean;
}

export function CheckoutPaymentFields({ register, errors, disabled }: CheckoutPaymentFieldsProps) {
  return (
    <FlexItem direction="col" gap="md" className="border-border-subtle rounded-xl border p-6">
      <FlexItem direction="col" gap="xs">
        {/* `<h3>`, matching "Guest details": both are sections of the checkout, and the
            outline should say they are siblings rather than making Payment look like a
            second page. */}
        <h3 className="text-ink text-lg font-semibold">Payment</h3>
        <p className="text-ink-muted text-sm">Demo payment · no card is charged</p>
      </FlexItem>

      <Input
        label="Card number"
        {...register('cardNumber')}
        disabled={disabled}
        placeholder="4242 4242 4242 4242"
        autoComplete="cc-number"
        {...(errors.cardNumber?.message && { error: errors.cardNumber.message })}
      />

      <FlexItem gap="md">
        <Input
          label="Expiry"
          {...register('cardExpiry')}
          disabled={disabled}
          placeholder="MM/YY"
          autoComplete="cc-exp"
          className="flex-1"
          {...(errors.cardExpiry?.message && { error: errors.cardExpiry.message })}
        />
        <Input
          label="CVC"
          {...register('cardCvc')}
          disabled={disabled}
          placeholder="123"
          autoComplete="cc-csc"
          className="flex-1"
          {...(errors.cardCvc?.message && { error: errors.cardCvc.message })}
        />
      </FlexItem>

      <p className="text-ink-muted text-xs">
        Use <span className="text-ink font-mono">4000 0000 0000 0002</span> to simulate a declined
        payment.
      </p>
    </FlexItem>
  );
}
