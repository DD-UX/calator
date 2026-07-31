import type { Meta, StoryObj } from '@storybook/react-vite';

import { Input } from './Input.tsx';

const meta: Meta<typeof Input> = {
  component: Input,
  parameters: {
    layout: 'padded',
  },
  argTypes: {
    disabled: {
      control: 'boolean',
    },
  },
};

export default meta;

type Story = StoryObj<typeof Input>;

export const Default: Story = {
  args: {
    label: 'Email',
    placeholder: 'Enter your email',
    type: 'email',
  },
};

export const WithHint: Story = {
  args: {
    label: 'Password',
    type: 'password',
    hint: 'Must be at least 8 characters',
  },
};

export const WithError: Story = {
  args: {
    label: 'Email',
    type: 'email',
    value: 'invalid',
    error: 'Please enter a valid email address',
  },
};

export const Disabled: Story = {
  args: {
    label: 'Email',
    type: 'email',
    value: 'user@example.com',
    disabled: true,
  },
};

export const AriaLabel: Story = {
  args: {
    'aria-label': 'Search destinations',
    placeholder: 'Search...',
    type: 'search',
  },
  parameters: {
    docs: {
      description: {
        story:
          'When a visible label is not desired, an explicit aria-label must be provided for accessibility.',
      },
    },
  },
};

export const AllStates: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <Input label="Default" placeholder="Enter text" />
      <Input label="With value" value="Some text" />
      <Input label="With hint" hint="This is a helpful hint" placeholder="Enter text" />
      <Input label="With error" error="This field is required" placeholder="Enter text" />
      <Input label="Disabled" disabled value="Cannot edit" />
    </div>
  ),
};

export const FocusVisible: Story = {
  args: {
    label: 'Focus me (Tab key)',
    placeholder: 'Tab to see focus ring',
  },
  parameters: {
    docs: {
      description: {
        story:
          'Tab to this input to see the focus ring. Error states show a danger-colored ring instead of the accent ring.',
      },
    },
  },
};

export const DifferentTypes: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <Input label="Text" type="text" placeholder="Text input" />
      <Input label="Email" type="email" placeholder="email@example.com" />
      <Input label="Password" type="password" placeholder="••••••••" />
      <Input label="Number" type="number" placeholder="42" />
      <Input label="Tel" type="tel" placeholder="+1 (555) 123-4567" />
      <Input label="URL" type="url" placeholder="https://example.com" />
      <Input label="Search" type="search" placeholder="Search..." />
    </div>
  ),
};
