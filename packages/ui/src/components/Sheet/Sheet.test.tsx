import { render, screen, waitForElementToBeRemoved } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderWithInstantMotion } from '../../test/motion.tsx';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from './Sheet.tsx';

describe('Sheet', () => {
  it('renders title and description', () => {
    render(
      <Sheet defaultOpen>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Test Title</SheetTitle>
            <SheetDescription>Test description</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>,
    );

    expect(screen.getByText('Test Title')).toBeTruthy();
    expect(screen.getByText('Test description')).toBeTruthy();
  });

  it('renders SheetTitle as h2', () => {
    render(
      <Sheet defaultOpen>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Title Text</SheetTitle>
          </SheetHeader>
        </SheetContent>
      </Sheet>,
    );

    const title = screen.getByText('Title Text');
    expect(title.tagName).toBe('H2');
  });

  it('renders close button with accessible name', () => {
    render(
      <Sheet defaultOpen>
        <SheetContent>
          <SheetClose />
          <SheetHeader>
            <SheetTitle>Title</SheetTitle>
          </SheetHeader>
        </SheetContent>
      </Sheet>,
    );

    const closeButton = screen.getByLabelText('Close');
    expect(closeButton).toBeTruthy();
  });

  it('renders close button with custom aria-label', () => {
    render(
      <Sheet defaultOpen>
        <SheetContent>
          <SheetClose aria-label="Close filters" />
          <SheetHeader>
            <SheetTitle>Title</SheetTitle>
          </SheetHeader>
        </SheetContent>
      </Sheet>,
    );

    const closeButton = screen.getByLabelText('Close filters');
    expect(closeButton).toBeTruthy();
  });

  it('renders sheet content', () => {
    render(
      <Sheet defaultOpen>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Title</SheetTitle>
          </SheetHeader>
          <div>Custom content</div>
        </SheetContent>
      </Sheet>,
    );

    expect(screen.getByText('Custom content')).toBeTruthy();
  });

  /** Same regression as Dialog — see Dialog.test.tsx for the full story. */
  it('renders nothing while closed', () => {
    render(
      <Sheet open={false}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
        </SheetContent>
      </Sheet>,
    );

    expect(screen.queryByText('Filters')).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.querySelectorAll('.fixed.inset-0')).toHaveLength(0);
  });

  it('removes the sheet from the document when it is dismissed', async () => {
    const user = userEvent.setup();

    renderWithInstantMotion(
      <Sheet defaultOpen>
        <SheetContent>
          <SheetClose />
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
        </SheetContent>
      </Sheet>,
    );

    await user.click(screen.getByLabelText('Close'));

    await waitForElementToBeRemoved(() => screen.queryByText('Filters'));
    expect(document.querySelectorAll('.fixed.inset-0')).toHaveLength(0);
  });

  /**
   * `side` used to be a ternary chain feeding Motion and a lookup feeding the
   * className, which is two places to forget an edge. Asserting one class from
   * each side pins that both maps still have all four keys.
   */
  it.each([
    ['left', 'left-0'],
    ['right', 'right-0'],
    ['top', 'top-0'],
    ['bottom', 'bottom-0'],
  ] as const)('positions a %s sheet against that edge', (side, edgeClass) => {
    render(
      <Sheet defaultOpen>
        <SheetContent side={side}>
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
        </SheetContent>
      </Sheet>,
    );

    expect(screen.getByRole('dialog')).toHaveClass(edgeClass);
  });
});
