import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { Tabs, TabsContent, TabsList, TabsTrigger } from './Tabs.tsx';

describe('Tabs', () => {
  it('renders tabs with default value', () => {
    render(
      <Tabs defaultValue="first">
        <TabsList>
          <TabsTrigger value="first">First</TabsTrigger>
          <TabsTrigger value="second">Second</TabsTrigger>
        </TabsList>
        <TabsContent value="first">First content</TabsContent>
        <TabsContent value="second">Second content</TabsContent>
      </Tabs>,
    );

    expect(screen.getByRole('tab', { name: 'First' })).toHaveAttribute('data-state', 'active');
    expect(screen.getByRole('tab', { name: 'Second' })).toHaveAttribute('data-state', 'inactive');
    expect(screen.getByText('First content')).toBeInTheDocument();
  });

  it('switches content when clicking a trigger', async () => {
    const user = userEvent.setup();

    render(
      <Tabs defaultValue="first">
        <TabsList>
          <TabsTrigger value="first">First</TabsTrigger>
          <TabsTrigger value="second">Second</TabsTrigger>
        </TabsList>
        <TabsContent value="first">First content</TabsContent>
        <TabsContent value="second">Second content</TabsContent>
      </Tabs>,
    );

    await user.click(screen.getByRole('tab', { name: 'Second' }));

    expect(screen.getByRole('tab', { name: 'Second' })).toHaveAttribute('data-state', 'active');
    expect(screen.getByText('Second content')).toBeInTheDocument();
  });

  it('handles arrow-key navigation (roving focus)', async () => {
    const user = userEvent.setup();

    render(
      <Tabs defaultValue="first">
        <TabsList>
          <TabsTrigger value="first">First</TabsTrigger>
          <TabsTrigger value="second">Second</TabsTrigger>
          <TabsTrigger value="third">Third</TabsTrigger>
        </TabsList>
        <TabsContent value="first">First content</TabsContent>
        <TabsContent value="second">Second content</TabsContent>
        <TabsContent value="third">Third content</TabsContent>
      </Tabs>,
    );

    const firstTab = screen.getByRole('tab', { name: 'First' });
    const secondTab = screen.getByRole('tab', { name: 'Second' });

    firstTab.focus();
    expect(document.activeElement).toBe(firstTab);

    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(secondTab);
  });

  it('respects disabled triggers', async () => {
    const user = userEvent.setup();

    render(
      <Tabs defaultValue="first">
        <TabsList>
          <TabsTrigger value="first">First</TabsTrigger>
          <TabsTrigger value="second" disabled>
            Second
          </TabsTrigger>
        </TabsList>
        <TabsContent value="first">First content</TabsContent>
        <TabsContent value="second">Second content</TabsContent>
      </Tabs>,
    );

    const disabledTab = screen.getByRole('tab', { name: 'Second' });
    expect(disabledTab).toBeDisabled();

    await user.click(disabledTab);
    // Should still be on first tab
    expect(screen.getByRole('tab', { name: 'First' })).toHaveAttribute('data-state', 'active');
  });

  it('calls onValueChange when switching tabs', async () => {
    const user = userEvent.setup();
    let capturedValue = '';

    render(
      <Tabs defaultValue="first" onValueChange={(value) => (capturedValue = value)}>
        <TabsList>
          <TabsTrigger value="first">First</TabsTrigger>
          <TabsTrigger value="second">Second</TabsTrigger>
        </TabsList>
        <TabsContent value="first">First content</TabsContent>
        <TabsContent value="second">Second content</TabsContent>
      </Tabs>,
    );

    await user.click(screen.getByRole('tab', { name: 'Second' }));
    expect(capturedValue).toBe('second');
  });
});
