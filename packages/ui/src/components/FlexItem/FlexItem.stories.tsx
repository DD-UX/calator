import type { Meta, StoryObj } from '@storybook/react-vite';

import { FlexItem } from './FlexItem.tsx';

const meta: Meta<typeof FlexItem> = {
  component: FlexItem,
  parameters: {
    layout: 'padded',
  },
  argTypes: {
    direction: {
      control: 'select',
      options: ['row', 'col'],
    },
    align: {
      control: 'select',
      options: ['start', 'center', 'end', 'stretch'],
    },
    justify: {
      control: 'select',
      options: ['start', 'center', 'end', 'between'],
    },
    gap: {
      control: 'select',
      options: ['none', 'xs', 'sm', 'md', 'lg', 'xl'],
    },
  },
};

export default meta;

type Story = StoryObj<typeof FlexItem>;

function Box({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-accent text-accent-contrast rounded-md px-4 py-2 ${className}`}>
      {children}
    </div>
  );
}

export const Row: Story = {
  args: {
    direction: 'row',
    gap: 'md',
  },
  render: (args) => (
    <FlexItem {...args}>
      <Box>One</Box>
      <Box>Two</Box>
      <Box>Three</Box>
    </FlexItem>
  ),
};

export const Column: Story = {
  args: {
    direction: 'col',
    gap: 'md',
  },
  render: (args) => (
    <FlexItem {...args}>
      <Box>One</Box>
      <Box>Two</Box>
      <Box>Three</Box>
    </FlexItem>
  ),
};

export const AlignCenter: Story = {
  args: {
    direction: 'row',
    align: 'center',
    gap: 'md',
  },
  render: (args) => (
    <FlexItem {...args} className="h-32">
      <Box>Short</Box>
      <Box className="py-8">Tall</Box>
      <Box>Short</Box>
    </FlexItem>
  ),
};

export const JustifyBetween: Story = {
  args: {
    direction: 'row',
    justify: 'between',
    gap: 'md',
  },
  render: (args) => (
    <FlexItem {...args} className="w-full">
      <Box>Left</Box>
      <Box>Right</Box>
    </FlexItem>
  ),
};

export const Wrap: Story = {
  args: {
    direction: 'row',
    gap: 'md',
    wrap: true,
  },
  render: (args) => (
    <FlexItem {...args} className="w-64">
      <Box>One</Box>
      <Box>Two</Box>
      <Box>Three</Box>
      <Box>Four</Box>
      <Box>Five</Box>
    </FlexItem>
  ),
};

export const Grow: Story = {
  args: {
    direction: 'col',
    gap: 'md',
    grow: true,
  },
  render: (args) => (
    <div className="flex h-64 flex-col gap-4">
      <Box>Fixed</Box>
      <FlexItem {...args} className="bg-surface-raised">
        <Box className="flex-1">Grows</Box>
      </FlexItem>
      <Box>Fixed</Box>
    </div>
  ),
};

export const GapScale: Story = {
  render: () => (
    <FlexItem direction="col" gap="lg">
      <FlexItem gap="none">
        <Box>none</Box>
        <Box>none</Box>
      </FlexItem>
      <FlexItem gap="xs">
        <Box>xs</Box>
        <Box>xs</Box>
      </FlexItem>
      <FlexItem gap="sm">
        <Box>sm</Box>
        <Box>sm</Box>
      </FlexItem>
      <FlexItem gap="md">
        <Box>md</Box>
        <Box>md</Box>
      </FlexItem>
      <FlexItem gap="lg">
        <Box>lg</Box>
        <Box>lg</Box>
      </FlexItem>
      <FlexItem gap="xl">
        <Box>xl</Box>
        <Box>xl</Box>
      </FlexItem>
    </FlexItem>
  ),
};
