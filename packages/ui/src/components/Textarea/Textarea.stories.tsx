import type { Meta, StoryObj } from '@storybook/react-vite';

import { Textarea } from './Textarea.tsx';

const meta: Meta<typeof Textarea> = {
  title: 'Components/Textarea',
  component: Textarea,
  parameters: {
    layout: 'padded',
  },
};

export default meta;

type Story = StoryObj<typeof Textarea>;

export const Default: Story = {
  args: {
    label: 'Bio',
  },
};

export const WithPlaceholder: Story = {
  args: {
    label: 'Review',
    placeholder: 'Share your experience...',
  },
};

export const Disabled: Story = {
  args: {
    label: 'Bio',
    disabled: true,
    defaultValue: 'This field is disabled.',
  },
};

export const Invalid: Story = {
  name: 'Invalid / Error',
  args: {
    label: 'Review',
    error: 'This field is required',
  },
};

export const WithHint: Story = {
  args: {
    label: 'Bio',
    hint: 'Maximum 500 characters',
  },
};

export const FocusVisible: Story = {
  render: () => (
    <div>
      <p className="text-ink-muted mb-4 text-sm">Tab to focus the textarea and see the ring.</p>
      <Textarea label="Review" placeholder="Your review..." />
    </div>
  ),
};

export const LongContent: Story = {
  args: {
    label: 'Review',
    rows: 8,
    defaultValue:
      'This is a longer review with multiple paragraphs to demonstrate the resize behavior.\n\nThe cabin was absolutely wonderful. Nestled in the woods with a beautiful view of the lake, it was the perfect getaway. The host was incredibly responsive and thoughtful.\n\nHighly recommend for anyone looking for a peaceful retreat!',
  },
};
