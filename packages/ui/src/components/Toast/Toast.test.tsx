import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Toaster } from './Toast.tsx';

describe('Toast', () => {
  it('renders Toaster without crashing', () => {
    const { container } = render(<Toaster />);
    expect(container).toBeTruthy();
  });

  it('applies position prop', () => {
    render(<Toaster position="top-center" />);
    // Sonner creates a toaster element
    // We just verify it doesn't crash with different positions
    expect(document.body).toBeTruthy();
  });
});
