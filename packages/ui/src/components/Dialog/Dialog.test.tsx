import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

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
});
