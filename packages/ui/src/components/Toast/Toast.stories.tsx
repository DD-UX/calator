import type { Meta, StoryObj } from '@storybook/react-vite';

import { toast, Toaster } from './Toast.tsx';

const meta: Meta<typeof Toaster> = {
  component: Toaster,
  parameters: {
    layout: 'centered',
  },
};

export default meta;

type Story = StoryObj<typeof Toaster>;

/**
 * Stories trigger toasts on render to demonstrate them. In a real app, toasts
 * are triggered by user actions or system events.
 */

export const Success: Story = {
  render: () => {
    return (
      <div className="flex flex-col gap-4">
        <Toaster position="bottom-right" />
        <button
          onClick={() => toast.success('Booking confirmed!')}
          className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2"
          type="button"
        >
          Show Success Toast
        </button>
        <p className="text-ink-muted max-w-sm text-sm">
          Success toasts use the `--cal-success` color (teal in classic, green in neon).
        </p>
      </div>
    );
  },
};

export const Error: Story = {
  render: () => {
    return (
      <div className="flex flex-col gap-4">
        <Toaster position="bottom-right" />
        <button
          onClick={() => toast.error('Payment failed. Please try again.')}
          className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2"
          type="button"
        >
          Show Error Toast
        </button>
        <p className="text-ink-muted max-w-sm text-sm">
          Error toasts use the `--cal-danger` color.
        </p>
      </div>
    );
  },
};

export const Info: Story = {
  render: () => {
    return (
      <div className="flex flex-col gap-4">
        <Toaster position="bottom-right" />
        <button
          onClick={() => toast.info('Your session will expire in 5 minutes.')}
          className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2"
          type="button"
        >
          Show Info Toast
        </button>
        <p className="text-ink-muted max-w-sm text-sm">Info toasts use the `--cal-accent` color.</p>
      </div>
    );
  },
};

export const WithDescription: Story = {
  render: () => {
    return (
      <div className="flex flex-col gap-4">
        <Toaster position="bottom-right" />
        <button
          onClick={() =>
            toast.success('Booking confirmed!', {
              description: 'Check your email for confirmation details.',
            })
          }
          className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2"
          type="button"
        >
          Show Toast with Description
        </button>
        <p className="text-ink-muted max-w-sm text-sm">
          Toasts can include an optional description for additional context.
        </p>
      </div>
    );
  },
};

export const WithAction: Story = {
  render: () => {
    return (
      <div className="flex flex-col gap-4">
        <Toaster position="bottom-right" />
        <button
          onClick={() =>
            toast.info('Booking saved as draft.', {
              action: {
                label: 'Continue',
                onClick: () => alert('Continue clicked!'),
              },
            })
          }
          className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2"
          type="button"
        >
          Show Toast with Action
        </button>
        <p className="text-ink-muted max-w-sm text-sm">
          Toasts can include an action button for related tasks.
        </p>
      </div>
    );
  },
};

export const Multiple: Story = {
  render: () => {
    return (
      <div className="flex flex-col gap-4">
        <Toaster position="bottom-right" />
        <button
          onClick={() => {
            toast.success('First toast');
            setTimeout(() => toast.info('Second toast'), 500);
            setTimeout(() => toast.error('Third toast'), 1000);
          }}
          className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2"
          type="button"
        >
          Show Multiple Toasts
        </button>
        <p className="text-ink-muted max-w-sm text-sm">
          Sonner handles stacking and dismissal. Toasts auto-dismiss after a duration (default 4s),
          or can be swiped away.
        </p>
      </div>
    );
  },
};

export const Positions: Story = {
  render: () => {
    return (
      <div className="flex flex-col gap-4">
        <Toaster position="bottom-right" />
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => toast.info('Top Left')}
            className="bg-surface-raised text-ink hover:bg-surface-sunken rounded-md px-3 py-2 text-sm"
            type="button"
          >
            Top Left
          </button>
          <button
            onClick={() => toast.info('Top Right')}
            className="bg-surface-raised text-ink hover:bg-surface-sunken rounded-md px-3 py-2 text-sm"
            type="button"
          >
            Top Right
          </button>
          <button
            onClick={() => toast.info('Bottom Left')}
            className="bg-surface-raised text-ink hover:bg-surface-sunken rounded-md px-3 py-2 text-sm"
            type="button"
          >
            Bottom Left
          </button>
          <button
            onClick={() => toast.info('Bottom Right')}
            className="bg-surface-raised text-ink hover:bg-surface-sunken rounded-md px-3 py-2 text-sm"
            type="button"
          >
            Bottom Right
          </button>
        </div>
        <p className="text-ink-muted max-w-sm text-sm">
          The Toaster position is configured once. All toasts appear in the same region.
        </p>
      </div>
    );
  },
};

export const LongMessage: Story = {
  render: () => {
    return (
      <div className="flex flex-col gap-4">
        <Toaster position="bottom-right" />
        <button
          onClick={() =>
            toast.success('Your booking has been successfully confirmed!', {
              description:
                'We have sent a confirmation email to your registered email address. Please check your inbox for the booking details and next steps.',
            })
          }
          className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2"
          type="button"
        >
          Show Long Message
        </button>
        <p className="text-ink-muted max-w-sm text-sm">
          Toasts expand to fit longer content while maintaining readability.
        </p>
      </div>
    );
  },
};
