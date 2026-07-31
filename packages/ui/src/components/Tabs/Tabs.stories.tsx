import type { Meta, StoryObj } from '@storybook/react-vite';
import React from 'react';

import { Tabs, TabsContent, TabsList, TabsTrigger } from './Tabs.tsx';

const meta: Meta<typeof Tabs> = {
  title: 'Components/Tabs',
  component: Tabs,
  parameters: {
    layout: 'padded',
  },
};

export default meta;

type Story = StoryObj<typeof Tabs>;

export const Default: Story = {
  render: () => (
    <Tabs defaultValue="account">
      <TabsList>
        <TabsTrigger value="account">Account</TabsTrigger>
        <TabsTrigger value="password">Password</TabsTrigger>
      </TabsList>
      <TabsContent value="account" className="mt-4">
        <p className="text-ink">Account settings content goes here.</p>
      </TabsContent>
      <TabsContent value="password" className="mt-4">
        <p className="text-ink">Password settings content goes here.</p>
      </TabsContent>
    </Tabs>
  ),
};

export const ThreeTabs: Story = {
  name: 'Three Tabs (Reviews)',
  render: () => (
    <Tabs defaultValue="to-review">
      <TabsList>
        <TabsTrigger value="to-review">To review</TabsTrigger>
        <TabsTrigger value="written">Written</TabsTrigger>
        <TabsTrigger value="about-you">About you</TabsTrigger>
      </TabsList>
      <TabsContent value="to-review" className="mt-4">
        <p className="text-ink">Stays waiting on your review appear here.</p>
      </TabsContent>
      <TabsContent value="written" className="mt-4">
        <p className="text-ink">Reviews you&apos;ve written appear here.</p>
      </TabsContent>
      <TabsContent value="about-you" className="mt-4">
        <p className="text-ink">Reviews hosts left about you appear here.</p>
      </TabsContent>
    </Tabs>
  ),
};

export const DisabledTab: Story = {
  render: () => (
    <Tabs defaultValue="enabled">
      <TabsList>
        <TabsTrigger value="enabled">Enabled</TabsTrigger>
        <TabsTrigger value="disabled" disabled>
          Disabled
        </TabsTrigger>
        <TabsTrigger value="also-enabled">Also enabled</TabsTrigger>
      </TabsList>
      <TabsContent value="enabled" className="mt-4">
        <p className="text-ink">Enabled tab content.</p>
      </TabsContent>
      <TabsContent value="disabled" className="mt-4">
        <p className="text-ink">You should not be able to see this.</p>
      </TabsContent>
      <TabsContent value="also-enabled" className="mt-4">
        <p className="text-ink">Another enabled tab content.</p>
      </TabsContent>
    </Tabs>
  ),
};

export const FocusVisible: Story = {
  render: () => (
    <div>
      <p className="text-ink-muted mb-4 text-sm">Tab into the tabs to see focus rings.</p>
      <Tabs defaultValue="first">
        <TabsList>
          <TabsTrigger value="first">First</TabsTrigger>
          <TabsTrigger value="second">Second</TabsTrigger>
          <TabsTrigger value="third">Third</TabsTrigger>
        </TabsList>
        <TabsContent value="first" className="mt-4">
          <p className="text-ink">First content.</p>
        </TabsContent>
        <TabsContent value="second" className="mt-4">
          <p className="text-ink">Second content.</p>
        </TabsContent>
        <TabsContent value="third" className="mt-4">
          <p className="text-ink">Third content.</p>
        </TabsContent>
      </Tabs>
    </div>
  ),
};

export const Controlled: Story = {
  render: function ControlledExample() {
    const [value, setValue] = React.useState('tab1');

    return (
      <div>
        <p className="text-ink-muted mb-4 text-sm">Current tab: {value}</p>
        <Tabs value={value} onValueChange={setValue}>
          <TabsList>
            <TabsTrigger value="tab1">Tab 1</TabsTrigger>
            <TabsTrigger value="tab2">Tab 2</TabsTrigger>
            <TabsTrigger value="tab3">Tab 3</TabsTrigger>
          </TabsList>
          <TabsContent value="tab1" className="mt-4">
            <p className="text-ink">Content for tab 1.</p>
          </TabsContent>
          <TabsContent value="tab2" className="mt-4">
            <p className="text-ink">Content for tab 2.</p>
          </TabsContent>
          <TabsContent value="tab3" className="mt-4">
            <p className="text-ink">Content for tab 3.</p>
          </TabsContent>
        </Tabs>
      </div>
    );
  },
};
