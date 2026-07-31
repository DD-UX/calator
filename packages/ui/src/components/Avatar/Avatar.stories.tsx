import type { Meta, StoryObj } from '@storybook/react-vite';

import { Avatar } from './Avatar.tsx';

const meta: Meta<typeof Avatar> = {
  title: 'Components/Avatar',
  component: Avatar,
  parameters: {
    layout: 'padded',
  },
};

export default meta;

type Story = StoryObj<typeof Avatar>;

const SAMPLE_IMAGE = 'https://picsum.photos/seed/maya/200/200';

export const WithImage: Story = {
  args: {
    name: 'Maya Santos',
    src: SAMPLE_IMAGE,
    alt: "Maya's avatar",
  },
};

export const BrokenImageUrl: Story = {
  name: 'Broken Image URL (proves fallback)',
  args: {
    name: 'Maya Santos',
    src: 'https://invalid.example/broken.jpg',
  },
};

export const InitialsOnly: Story = {
  args: {
    name: 'Maya Santos',
  },
};

export const SingleWordName: Story = {
  args: {
    name: 'Maya',
  },
};

export const AllSizes: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <Avatar name="Maya Santos" src={SAMPLE_IMAGE} size="sm" />
      <Avatar name="Maya Santos" src={SAMPLE_IMAGE} size="md" />
      <Avatar name="Maya Santos" src={SAMPLE_IMAGE} size="lg" />
    </div>
  ),
};

export const WithGoldRing: Story = {
  args: {
    name: 'Maya Santos',
    src: SAMPLE_IMAGE,
    ring: true,
  },
};

export const FocusVisibleAsTriggerChild: Story = {
  name: 'Focus Visible (as trigger child)',
  render: () => (
    <div>
      <p className="text-ink-muted mb-4 text-sm">Tab to focus the button containing the avatar.</p>
      <button
        type="button"
        className="focus-visible:ring-ring rounded-full focus-visible:ring-2 focus-visible:outline-none"
      >
        <Avatar name="Maya Santos" src={SAMPLE_IMAGE} />
      </button>
    </div>
  ),
};
