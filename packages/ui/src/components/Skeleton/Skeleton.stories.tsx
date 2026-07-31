import type { Meta, StoryObj } from '@storybook/react-vite';

import { Skeleton, SkeletonCard, SkeletonText } from './Skeleton.tsx';

const meta: Meta<typeof Skeleton> = {
  component: Skeleton,
  parameters: {
    layout: 'padded',
  },
};

export default meta;

type Story = StoryObj<typeof Skeleton>;

export const Default: Story = {
  args: {
    className: 'h-12 w-48',
  },
};

export const TextLine: Story = {
  render: () => <SkeletonText className="w-64" />,
};

export const Card: Story = {
  render: () => <SkeletonCard />,
};

export const TextBlock: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <SkeletonText className="w-64" />
      <SkeletonText className="w-full" />
      <SkeletonText className="w-5/6" />
      <SkeletonText className="w-4/6" />
    </div>
  ),
};

export const StayCardSkeleton: Story = {
  render: () => (
    <div className="border-border bg-surface flex flex-col gap-3 rounded-lg border p-4">
      <Skeleton className="h-48 w-full rounded-md" />
      <div className="flex flex-col gap-2">
        <SkeletonText className="w-3/4" />
        <SkeletonText className="w-1/2" />
      </div>
      <div className="flex items-center justify-between">
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-8 w-24" />
      </div>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Structural-twin placeholder for a stay card. Same dimensions and grid as the real content, so there is zero layout shift when data arrives.',
      },
    },
  },
};

export const GridSkeleton: Story = {
  render: () => (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
    </div>
  ),
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        story: 'Skeleton grid matching the real content grid layout.',
      },
    },
  },
};

export const DetailsSkeleton: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <SkeletonText className="h-8 w-2/3" />
        <SkeletonText className="w-1/3" />
      </div>
      <Skeleton className="h-64 w-full" />
      <div className="flex flex-col gap-2">
        <SkeletonText className="w-full" />
        <SkeletonText className="w-full" />
        <SkeletonText className="w-5/6" />
        <SkeletonText className="w-4/6" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
      </div>
    </div>
  ),
};

export const ReducedMotion: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <p className="text-ink-muted text-sm">
        Under prefers-reduced-motion, the pulse animation stops. The placeholder structure remains
        (preventing layout shift), but without the perpetual motion.
      </p>
      <Skeleton className="h-12 w-64" />
      <SkeletonCard />
    </div>
  ),
};
