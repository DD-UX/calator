import type { Meta, StoryObj } from '@storybook/react-vite';

import { ImageWithFallback } from './ImageWithFallback.tsx';

const meta: Meta<typeof ImageWithFallback> = {
  component: ImageWithFallback,
  parameters: {
    layout: 'padded',
  },
};

export default meta;

type Story = StoryObj<typeof ImageWithFallback>;

export const Default: Story = {
  args: {
    src: 'https://picsum.photos/seed/calator-demo/400/300',
    alt: 'Demo image from picsum',
    className: 'h-64 w-full rounded-lg object-cover',
  },
};

export const ForcedFallback: Story = {
  args: {
    src: 'https://deliberately-broken-url-that-will-never-resolve.invalid/image.jpg',
    alt: 'Broken image to demonstrate fallback gradient',
    className: 'h-64 w-full rounded-lg',
  },
};

export const DifferentSeeds: Story = {
  render: () => (
    <div className="grid grid-cols-2 gap-4">
      <ImageWithFallback
        src="https://picsum.photos/seed/stay-1/200/150"
        alt="Stay 1"
        className="h-32 w-full rounded-md object-cover"
      />
      <ImageWithFallback
        src="https://picsum.photos/seed/stay-2/200/150"
        alt="Stay 2"
        className="h-32 w-full rounded-md object-cover"
      />
      <ImageWithFallback
        src="https://picsum.photos/seed/stay-3/200/150"
        alt="Stay 3"
        className="h-32 w-full rounded-md object-cover"
      />
      <ImageWithFallback
        src="https://picsum.photos/seed/stay-4/200/150"
        alt="Stay 4"
        className="h-32 w-full rounded-md object-cover"
      />
    </div>
  ),
};

export const FallbackDeterminism: Story = {
  render: () => (
    <div className="grid grid-cols-3 gap-4">
      <div>
        <p className="text-ink-muted mb-2 text-sm">Same src → same gradient</p>
        <ImageWithFallback
          src="seed-alpha"
          alt="Alpha fallback"
          className="h-32 w-full rounded-md"
        />
      </div>
      <div>
        <p className="text-ink-muted mb-2 text-sm">Same src again</p>
        <ImageWithFallback
          src="seed-alpha"
          alt="Alpha fallback duplicate"
          className="h-32 w-full rounded-md"
        />
      </div>
      <div>
        <p className="text-ink-muted mb-2 text-sm">Different src → different gradient</p>
        <ImageWithFallback src="seed-beta" alt="Beta fallback" className="h-32 w-full rounded-md" />
      </div>
    </div>
  ),
};

export const EmptySrc: Story = {
  args: {
    src: '',
    alt: 'Empty src shows fallback immediately',
    className: 'h-64 w-full rounded-lg',
  },
};
