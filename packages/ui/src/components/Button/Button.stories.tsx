import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from './Button.tsx';

const meta: Meta<typeof Button> = {
  component: Button,
  parameters: {
    layout: 'padded',
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'ghost', 'destructive'],
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg', 'icon'],
    },
    loading: {
      control: 'boolean',
    },
    disabled: {
      control: 'boolean',
    },
  },
};

export default meta;

type Story = StoryObj<typeof Button>;

export const Primary: Story = {
  args: {
    variant: 'primary',
    children: 'Book now',
  },
};

export const Secondary: Story = {
  args: {
    variant: 'secondary',
    children: 'View details',
  },
};

export const Ghost: Story = {
  args: {
    variant: 'ghost',
    children: 'Cancel',
  },
};

export const Destructive: Story = {
  args: {
    variant: 'destructive',
    children: 'Delete booking',
  },
};

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <div className="flex gap-4">
        <Button variant="primary">Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="destructive">Destructive</Button>
      </div>
    </div>
  ),
};

export const AllSizes: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <Button size="sm">Small</Button>
        <Button size="md">Medium</Button>
        <Button size="lg">Large</Button>
        <Button size="icon" aria-label="Icon button">
          ★
        </Button>
      </div>
    </div>
  ),
};

export const Loading: Story = {
  args: {
    loading: true,
    children: 'Processing',
  },
};

export const LoadingStates: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <div className="flex gap-4">
        <Button variant="primary" loading>
          Booking...
        </Button>
        <Button variant="secondary" loading>
          Loading...
        </Button>
        <Button variant="ghost" loading>
          Processing...
        </Button>
        <Button variant="destructive" loading>
          Deleting...
        </Button>
      </div>
    </div>
  ),
};

export const Disabled: Story = {
  args: {
    disabled: true,
    children: 'Book now',
  },
};

export const DisabledStates: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <div className="flex gap-4">
        <Button variant="primary" disabled>
          Primary disabled
        </Button>
        <Button variant="secondary" disabled>
          Secondary disabled
        </Button>
        <Button variant="ghost" disabled>
          Ghost disabled
        </Button>
        <Button variant="destructive" disabled>
          Destructive disabled
        </Button>
      </div>
    </div>
  ),
};

export const FocusVisible: Story = {
  args: {
    variant: 'primary',
    children: 'Focus me (Tab key)',
  },
  parameters: {
    docs: {
      description: {
        story:
          'Tab to this button to see the focus ring. The ring uses the theme accent color and is offset from the button edge for clarity.',
      },
    },
  },
};

export const ReducedMotion: Story = {
  args: {
    loading: true,
    children: 'Loading',
  },
  parameters: {
    docs: {
      description: {
        story:
          'Under prefers-reduced-motion, the spinner icon does not rotate. A static icon signals "in progress" without the motion distraction.',
      },
    },
  },
};

export const AsChild: Story = {
  render: () => (
    <Button asChild variant="primary">
      <a href="#example">Link styled as button</a>
    </Button>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'The asChild prop uses Radix Slot to merge props into the child element, allowing semantic HTML (like <a>) with Button styling.',
      },
    },
  },
};
