import type { Meta, StoryObj } from '@storybook/react-vite';
import type { PropsWithChildren } from 'react';
import { useState } from 'react';

import { StarRating } from './StarRating.tsx';

const meta: Meta<typeof StarRating> = {
  component: StarRating,
  parameters: {
    layout: 'padded',
  },
};

export default meta;

type Story = StoryObj<typeof StarRating>;

export const ReadOnlyInteger: Story = {
  args: {
    value: 4,
  },
};

export const ReadOnlyDecimal: Story = {
  args: {
    value: 4.3,
  },
  parameters: {
    docs: {
      description: {
        story:
          'Decimal ratings (aggregates) display with partial star fill. This is the avg_rating display mode.',
      },
    },
  },
};

export const ReadOnlyAllValues: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <StarRating value={5} />
        <span className="text-ink text-sm">5.0</span>
      </div>
      <div className="flex items-center gap-3">
        <StarRating value={4.7} />
        <span className="text-ink text-sm">4.7 (average)</span>
      </div>
      <div className="flex items-center gap-3">
        <StarRating value={4.3} />
        <span className="text-ink text-sm">4.3 (average)</span>
      </div>
      <div className="flex items-center gap-3">
        <StarRating value={4} />
        <span className="text-ink text-sm">4.0</span>
      </div>
      <div className="flex items-center gap-3">
        <StarRating value={3.5} />
        <span className="text-ink text-sm">3.5 (average)</span>
      </div>
      <div className="flex items-center gap-3">
        <StarRating value={2.8} />
        <span className="text-ink text-sm">2.8 (average)</span>
      </div>
    </div>
  ),
};

/**
 * Interactive `StarRating` is controlled, so every interactive story needs a
 * `useState`. Storybook's `render` is a plain function the runtime calls rather
 * than a component it mounts, so a hook written inside one breaks the rules of
 * hooks — and the way it breaks in practice is one story inheriting another's
 * selection.
 *
 * The three interactive stories differed only in the wording of their readout
 * ("You selected" / "Current rating" / "Selected"), which is incidental: they
 * demonstrate the same thing. One readout, one harness, and each story below is
 * then visibly about its arguments.
 */
interface StarRatingDemoProps extends PropsWithChildren {
  label: string;
  initialRating?: number;
}

function StarRatingDemo({ label, initialRating = 0, children }: StarRatingDemoProps) {
  const [rating, setRating] = useState(initialRating);

  return (
    <div className="flex flex-col gap-3">
      <StarRating label={label} value={rating} onChange={setRating} />
      {children}
      {rating > 0 && (
        <p className="text-ink-muted text-sm">
          Selected: {rating} {rating === 1 ? 'star' : 'stars'}
        </p>
      )}
    </div>
  );
}

export const Interactive: Story = {
  render: () => <StarRatingDemo label="Rate your stay" />,
  parameters: {
    docs: {
      description: {
        story: 'Interactive mode only emits integers 1–5. Click stars or use arrow keys to rate.',
      },
    },
  },
};

export const InteractivePreselected: Story = {
  render: () => <StarRatingDemo label="Update your rating" initialRating={4} />,
};

export const KeyboardNavigation: Story = {
  render: () => (
    <StarRatingDemo label="Rate with keyboard">
      <p className="text-ink-muted text-sm">
        Tab to focus, then use arrow keys to select a rating, Space/Enter to confirm.
      </p>
    </StarRatingDemo>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Because the component is built as a real radio group, arrow key navigation works automatically.',
      },
    },
  },
};

export const RealWorldExample: Story = {
  render: () => (
    <div className="border-border bg-surface flex flex-col gap-4 rounded-lg border p-4">
      <div className="flex items-center gap-3">
        <StarRating value={4.3} />
        <span className="text-ink text-base font-medium">4.3</span>
        <span className="text-ink-muted text-sm">(127 reviews)</span>
      </div>
      <div className="border-border border-t pt-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-ink-muted text-sm">Cleanliness</span>
            <StarRating value={4.8} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-ink-muted text-sm">Location</span>
            <StarRating value={4.5} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-ink-muted text-sm">Value</span>
            <StarRating value={4.0} />
          </div>
        </div>
      </div>
    </div>
  ),
};
