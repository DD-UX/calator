import type { Meta, StoryObj } from '@storybook/react-vite';
// Need React import for the Controlled story
import React from 'react';

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './Dialog.tsx';

const meta: Meta<typeof Dialog> = {
  component: Dialog,
  parameters: {
    layout: 'centered',
  },
};

export default meta;

type Story = StoryObj<typeof Dialog>;

/**
 * Stories render OPEN by default (via `defaultOpen`) so the a11y sweep can
 * audit the overlay. Without this, the sweep only sees the trigger button
 * and the dialog content is never scanned — a gate that passes vacuously.
 */

export const Default: Story = {
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2">
        Open Dialog
      </DialogTrigger>
      <DialogContent>
        <DialogClose />
        <DialogHeader>
          <DialogTitle>Default Dialog</DialogTitle>
          <DialogDescription>
            A centered modal with a scrim overlay, opacity + scale entrance, and a visible close
            button. The title is required by Radix for a11y.
          </DialogDescription>
        </DialogHeader>
        <div className="px-6 py-4">
          <p className="text-ink">
            This is the dialog body. It can contain any content and will scroll internally if it
            exceeds 90vh.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  ),
};

export const WithFooter: Story = {
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2">
        Open Dialog with Footer
      </DialogTrigger>
      <DialogContent>
        <DialogClose />
        <DialogHeader>
          <DialogTitle>Confirm Action</DialogTitle>
          <DialogDescription>
            Are you sure you want to proceed? This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <div className="px-6 py-4">
          <p className="text-ink">
            This dialog includes a footer with action buttons. The close button remains visible in
            the top-right corner.
          </p>
        </div>
        <DialogFooter>
          <button
            type="button"
            className="bg-surface-raised text-ink hover:bg-surface-sunken rounded-md px-4 py-2"
          >
            Cancel
          </button>
          <button
            type="button"
            className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2"
          >
            Confirm
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

export const ScrollableContent: Story = {
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2">
        Open Scrollable Dialog
      </DialogTrigger>
      <DialogContent>
        <DialogClose />
        <DialogHeader>
          <DialogTitle>Long Content Dialog</DialogTitle>
          <DialogDescription>
            When content exceeds 90vh, the dialog body scrolls internally while the header and
            footer remain visible.
          </DialogDescription>
        </DialogHeader>
        <div className="px-6 py-4">
          <div className="flex flex-col gap-4">
            {Array.from({ length: 20 }, (_, i) => (
              <p key={i} className="text-ink">
                Paragraph {i + 1}: This is sample content to demonstrate scrolling behavior. The
                dialog has a max-height of 90vh, ensuring it never exceeds the viewport.
              </p>
            ))}
          </div>
        </div>
        <DialogFooter>
          <button
            type="button"
            className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2"
          >
            Got it
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

export const Controlled: Story = {
  render: function ControlledStory() {
    const [open, setOpen] = React.useState(true);

    return (
      <div className="flex flex-col gap-4">
        <button
          onClick={() => setOpen(true)}
          className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2"
          type="button"
        >
          Open Controlled Dialog
        </button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogClose />
            <DialogHeader>
              <DialogTitle>Controlled Dialog</DialogTitle>
              <DialogDescription>
                This dialog is controlled via `open` and `onOpenChange` props. The parent manages
                the state.
              </DialogDescription>
            </DialogHeader>
            <div className="px-6 py-4">
              <p className="text-ink">
                The dialog can be closed via the close button, the Escape key, or by clicking the
                backdrop. All of these trigger `onOpenChange(false)`.
              </p>
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2"
              >
                Close
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  },
};

export const CustomCloseButton: Story = {
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2">
        Open Dialog
      </DialogTrigger>
      <DialogContent>
        <DialogClose aria-label="Dismiss notification">
          {/* Custom close button content */}
        </DialogClose>
        <DialogHeader>
          <DialogTitle>Custom Close Label</DialogTitle>
          <DialogDescription>
            The close button has a custom `aria-label` for context-specific accessible names.
          </DialogDescription>
        </DialogHeader>
        <div className="px-6 py-4">
          <p className="text-ink">
            The aria-label prop on DialogClose overrides the default "Close dialog" label. This is
            useful when the dialog has a specific context (e.g., "Dismiss notification", "Cancel
            booking").
          </p>
        </div>
      </DialogContent>
    </Dialog>
  ),
};
