import { render, screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderWithInstantMotion } from '../../test/motion.tsx';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
   * A layout assertion, which is normally a smell — jsdom computes no geometry, so
   * this can only read back the class. It earns its place because the alternative
   * is a screenshot diff for a rule that is one token wide, and because the bug it
   * pins was found by eye and would be found by eye again: the footer laid its
   * actions out from the LEADING edge, so "Cancel / Submit review" sat under the
   * form's first field instead of under the corner the pointer ends up in.
   */
  it('trails its actions on the row layout', () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm booking</DialogTitle>
          </DialogHeader>
          <DialogFooter>
            <button type="button">Cancel</button>
            <button type="submit">Confirm</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );

    const footer = screen.getByText('Confirm').parentElement;
    expect(footer).toHaveClass('sm:justify-end');
    // Only on the row. Stacked, the primary's prominence comes from `flex-col-reverse`
    // putting it on top, and justifying a cross-stacked column means nothing.
    expect(footer).toHaveClass('flex-col-reverse');
    expect(footer).not.toHaveClass('justify-end');
  });

  /**
   * The padding contract, pinned from the side that broke: a consumer reached for
   * `p-6` on the surface expecting one gutter and got the header's and the footer's
   * doubled to 48px while the body stayed on 24. The surface owns no padding so the
   * gallery lightbox can bleed an image to its corners.
   */
  it('leaves the surface padding-free and lets header and footer own theirs', () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm booking</DialogTitle>
          </DialogHeader>
          <DialogFooter>
            <button type="submit">Confirm</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );

    const surface = screen.getByRole('dialog');
    expect(surface.className).not.toMatch(/(^|\s)p-\d/);
    expect(screen.getByText('Confirm booking').parentElement).toHaveClass('px-6', 'pt-6');
    expect(screen.getByText('Confirm').parentElement).toHaveClass('px-6', 'pb-6');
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

  /**
   * A class assertion, and the same kind of smell as the layout one above — jsdom
   * resolves no custom properties, so this cannot measure a colour. It earns its place
   * because the bug it pins is invisible to everything else we run: axe does not judge
   * a decorative backdrop's lightness, and every story renders the dialog OPEN and
   * looking correct in classic.
   *
   * The backdrop used to be `bg-ink/50`. `--cal-ink` is the TEXT colour, so in classic
   * it read as a dark scrim by coincidence and in neon it painted a near-white sheet
   * over a night-mode page — measured at oklab lightness 0.93. `--cal-overlay` is dark
   * in both themes, which is the only property a modal backdrop actually needs.
   */
  it('darkens the page with a token that does not invert between themes', () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm booking</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );

    const [backdrop] = document.querySelectorAll('.fixed.inset-0');
    expect(backdrop).toHaveClass('bg-overlay/50');
    // The regression is specifically a reach back for the text colour.
    expect(backdrop?.className).not.toMatch(/bg-ink/);
  });

  /**
   * Where focus lands after a dismissal is the consumer's call, and the only way to make
   * it is this event.
   *
   * The prop is forwarded rather than swallowed because the default restore was measured
   * putting focus on `<body>` in a real page — a keyboard visitor closing a dialog was
   * returned to the top of the document. The assertion is on the OUTCOME, not on the
   * handler having been called: a spy would still pass if the prop stopped reaching
   * Radix and the callback fired at some other moment when the trap was still up and
   * would undo it.
   */
  it('lets the consumer choose where focus lands when it closes', async () => {
    const user = userEvent.setup();

    function Harness() {
      return (
        <>
          <button type="button" data-testid="landing-pad">
            Somewhere else
          </button>
          <Dialog defaultOpen>
            <DialogContent
              onCloseAutoFocus={(event) => {
                event.preventDefault();
                document.querySelector<HTMLButtonElement>('[data-testid="landing-pad"]')?.focus();
              }}
            >
              <DialogClose />
              <DialogHeader>
                <DialogTitle>Confirm booking</DialogTitle>
              </DialogHeader>
            </DialogContent>
          </Dialog>
        </>
      );
    }

    renderWithInstantMotion(<Harness />);

    await user.click(screen.getByLabelText('Close dialog'));

    // `waitFor`, not `waitForElementToBeRemoved`: motion is instant under this harness,
    // so the dialog is already gone by the first await and that helper throws when the
    // element it was asked to watch never existed for it to see.
    await waitFor(() => expect(screen.getByTestId('landing-pad')).toHaveFocus());
  });
});
