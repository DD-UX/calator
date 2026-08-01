import type { Meta, StoryObj } from '@storybook/react-vite';

import { Badge } from './Badge.tsx';

const meta: Meta<typeof Badge> = {
  component: Badge,
  parameters: {
    layout: 'padded',
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['neutral', 'accent', 'success', 'warning', 'danger', 'gold'],
    },
  },
};

export default meta;

type Story = StoryObj<typeof Badge>;

export const Neutral: Story = {
  args: {
    variant: 'neutral',
    children: 'Neutral',
  },
};

export const Accent: Story = {
  args: {
    variant: 'accent',
    children: 'Featured',
  },
};

export const Success: Story = {
  args: {
    variant: 'success',
    children: 'Available',
  },
};

export const Warning: Story = {
  args: {
    variant: 'warning',
    children: 'Limited availability',
  },
};

export const Danger: Story = {
  args: {
    variant: 'danger',
    children: 'Unavailable',
  },
};

export const Gold: Story = {
  args: {
    variant: 'gold',
    children: '$120/night',
  },
};

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      <Badge variant="neutral">Neutral</Badge>
      <Badge variant="accent">Accent</Badge>
      <Badge variant="success">Success</Badge>
      <Badge variant="warning">Warning</Badge>
      <Badge variant="danger">Danger</Badge>
      <Badge variant="gold">Gold</Badge>
    </div>
  ),
};

export const RealWorldExamples: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <span className="text-ink text-sm">Booking status:</span>
        <Badge variant="success">Confirmed</Badge>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-ink text-sm">Price highlight:</span>
        <Badge variant="gold">Best deal</Badge>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-ink text-sm">Availability:</span>
        <Badge variant="warning">Only 2 left</Badge>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-ink text-sm">Feature:</span>
        <Badge variant="accent">Free cancellation</Badge>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-ink text-sm">Property type:</span>
        <Badge variant="neutral">Apartment</Badge>
      </div>
    </div>
  ),
};

export const WithIcons: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      <Badge variant="success">✓ Verified</Badge>
      <Badge variant="gold">★ Top rated</Badge>
      <Badge variant="accent">♥ Popular</Badge>
      <Badge variant="warning">⚠ Last room</Badge>
    </div>
  ),
};

/**
 * Stay-type color coding — decorative classification, never interactive.
 *
 * Each type gets a color pair (foreground/background) that is consistent across
 * the app. Same type = same color on every surface. These colors are NEVER used
 * on buttons — the color grammar stands: teal acts, gold informs, the heart loves,
 * type colors classify.
 */
export const StayTypes: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      <Badge stayType="hotel" className="capitalize">
        Hotel
      </Badge>
      <Badge stayType="apartment" className="capitalize">
        Apartment
      </Badge>
      <Badge stayType="cabin" className="capitalize">
        Cabin
      </Badge>
      <Badge stayType="unique" className="capitalize">
        Unique
      </Badge>
    </div>
  ),
};
