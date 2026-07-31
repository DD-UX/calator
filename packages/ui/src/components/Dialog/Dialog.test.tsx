import { render, screen, waitForElementToBeRemoved } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderWithInstantMotion } from '../../test/motion.tsx';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './Dialog.tsx';

describe('Dialog', () => {
  it('renders title and description', () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Test Title</DialogTitle>
            <DialogDescription>Test description</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );

    expect(screen.getByText('Test Title')).toBeTruthy();
    expect(screen.getByText('Test description')).toBeTruthy();
  });

  it('renders DialogTitle as h2', () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Title Text</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );

    const title = screen.getByText('Title Text');
    expect(title.tagName).toBe('H2');
  });

  it('renders close button with accessible name', () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogClose />
          <DialogHeader>
            <DialogTitle>Title</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );

    const closeButton = screen.getByLabelText('Close dialog');
    expect(closeButton).toBeTruthy();
  });

  it('renders close button with custom aria-label', () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogClose aria-label="Dismiss notification" />
          <DialogHeader>
            <DialogTitle>Title</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );

    const closeButton = screen.getByLabelText('Dismiss notification');
    expect(closeButton).toBeTruthy();
  });

  it('renders dialog content', () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Title</DialogTitle>
          </DialogHeader>
          <div>Custom content</div>
        </DialogContent>
      </Dialog>,
    );

    expect(screen.getByText('Custom content')).toBeTruthy();
  });

  /**
   * Every test above opens the dialog, which is why all of them passed against a
   * version that never closed it. The regression: `AnimatePresence` wrapped a
   * `forceMount` portal that was never gated on `open`, so a closed dialog kept
   * its content — and a `fixed inset-0 z-50` overlay — in the document, invisibly
   * eating every click on the page behind it.
   */
  it('renders nothing while closed', () => {
    render(
      <Dialog open={false}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm booking</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );

    expect(screen.queryByText('Confirm booking')).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    // The overlay is the part with teeth: it has no text and no role, so it can
    // only be found by the class that makes it cover the viewport.
    expect(document.querySelectorAll('.fixed.inset-0')).toHaveLength(0);
  });

  /**
   * The other half of the same regression. Rendering closed proves the gate
   * exists; closing an OPEN dialog proves Motion actually hands the subtree back
   * — an exit animation that never resolves leaves the dialog on screen forever,
   * and that failure is invisible to a test that only ever renders `open={false}`.
   */
  it('removes the dialog from the document when it is dismissed', async () => {
    const user = userEvent.setup();

    renderWithInstantMotion(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogClose />
          <DialogHeader>
            <DialogTitle>Confirm booking</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );

    await user.click(screen.getByLabelText('Close dialog'));

    await waitForElementToBeRemoved(() => screen.queryByText('Confirm booking'));
    expect(document.querySelectorAll('.fixed.inset-0')).toHaveLength(0);
  });
});
