import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ConfirmationCode } from './ConfirmationCode.tsx';

describe('ConfirmationCode', () => {
  it('renders the confirmation code as a code element', () => {
    // WHY: A confirmation code is fixed-width, monospace-ish text — `<code>` is the
    // semantic choice, and it gets a distinct visual treatment.
    render(<ConfirmationCode code="CAL-7F3K9Q" />);

    const codeElement = screen.getByText('CAL-7F3K9Q');
    expect(codeElement).toBeInTheDocument();
    expect(codeElement.tagName).toBe('CODE');
  });

  it('is easy to select for copy-paste', () => {
    // WHY: The code is often pasted into an email or chat. It must be selectable as one
    // click-drag, not buried in a complex tree that makes the drag select everything else.
    const { container } = render(<ConfirmationCode code="CAL-7F3K9Q" />);

    // The code is the only text content in its container
    const codeText = container.textContent;
    expect(codeText).toBe('CAL-7F3K9Q');
  });
});
