import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import type { SelectOptionType } from './Select.tsx';
import { Select } from './Select.tsx';

const meta: Meta<typeof Select> = {
  component: Select,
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

type Story = StoryObj<typeof Select>;

const SORT_OPTIONS = [
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Highest Rated' },
  { value: 'popular', label: 'Most Popular' },
];

const GUEST_OPTIONS = [
  { value: '1', label: '1 guest' },
  { value: '2', label: '2 guests' },
  { value: '3', label: '3 guests' },
  { value: '4', label: '4 guests' },
  { value: '5', label: '5+ guests' },
];

/**
 * A controlled `Select` needs state, and Storybook's `render` is a plain
 * function rather than a component — a `useState` written inside one breaks the
 * rules of hooks, and the way it breaks in practice is one story inheriting
 * another's selection.
 *
 * Keeping the harness in one component also keeps the stories honest: a story
 * whose whole body is `<ControlledSelect …/>` is visibly about its arguments,
 * not about its wiring.
 */
interface ControlledSelectProps {
  label: string;
  options: SelectOptionType[];
  placeholder?: string;
  initialValue?: string;
}

function ControlledSelect({ initialValue = '', ...props }: ControlledSelectProps) {
  const [value, setValue] = useState(initialValue);

  return <Select {...props} value={value} onValueChange={setValue} />;
}

export const Default: Story = {
  args: {
    label: 'Sort by',
    options: SORT_OPTIONS,
    placeholder: 'Select sort order',
  },
};

export const WithValue: Story = {
  render: () => (
    <ControlledSelect
      label="Sort by"
      options={SORT_OPTIONS}
      initialValue="price-asc"
      placeholder="Select sort order"
    />
  ),
};

export const Guests: Story = {
  render: () => (
    <ControlledSelect
      label="Guests"
      options={GUEST_OPTIONS}
      initialValue="2"
      placeholder="Select guests"
    />
  ),
};

export const Disabled: Story = {
  args: {
    label: 'Sort by',
    options: SORT_OPTIONS,
    disabled: true,
    value: 'price-asc',
  },
};

const ROOM_STATUS_OPTIONS: SelectOptionType[] = [
  { value: 'available', label: 'Available room' },
  { value: 'booked', label: 'Fully booked', disabled: true },
  { value: 'pending', label: 'Pending approval', disabled: true },
];

export const DisabledOptions: Story = {
  args: {
    label: 'Room status',
    options: ROOM_STATUS_OPTIONS,
    placeholder: 'Select status',
  },
};

export const AriaLabel: Story = {
  args: {
    'aria-label': 'Filter by location',
    options: [
      { value: 'paris', label: 'Paris' },
      { value: 'london', label: 'London' },
      { value: 'tokyo', label: 'Tokyo' },
    ],
    placeholder: 'All locations',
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

export const FocusVisible: Story = {
  args: {
    label: 'Focus me (Tab key)',
    options: SORT_OPTIONS,
    placeholder: 'Tab to see focus ring',
  },
  parameters: {
    docs: {
      description: {
        story:
          'Tab to this select to see the focus ring. The dropdown content animates in with opacity and scale.',
      },
    },
  },
};

export const AllStates: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <ControlledSelect
        label="Default (no selection)"
        options={SORT_OPTIONS}
        placeholder="Select an option"
      />
      <ControlledSelect label="With selection" options={SORT_OPTIONS} initialValue="price-asc" />
      <Select label="Disabled" options={SORT_OPTIONS} disabled value="price-asc" />
    </div>
  ),
};
