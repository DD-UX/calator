'use client';

import type { PropsWithChildren } from 'react';
import { motion } from 'motion/react';
import { Tabs as TabsPrimitive } from 'radix-ui';

import { cn } from '../../lib/cn.ts';
import { DISABLED_CUSTOM } from '../../lib/disabled.ts';
import { useTapPreset } from '../motion/pressVariants.ts';

/**
 * Tabs — compound tabbed navigation primitive.
 *
 * Compound API: Tabs (root), TabsList, TabsTrigger, TabsContent.
 *
 * MOTION: Triggers use TAP preset (tap-only, no hover scale) because tabs own
 * their hover language through the active/inactive color treatment.
 *
 * ACCESSIBILITY: Radix handles arrow-key roving focus automatically. Focus-visible
 * ring is visible over all variants. Disabled triggers use DISABLED_CUSTOM.
 *
 * ACTIVE TREATMENT: Active trigger gets --cal-accent-soft background + --cal-ink
 * foreground (a variant that paints a background owns its foreground). Inactive:
 * transparent + ink-muted, hover to surface-sunken.
 */

export interface TabsProps extends PropsWithChildren {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  className?: string;
}

export function Tabs({ className, ...props }: TabsProps) {
  return <TabsPrimitive.Root className={cn(className)} {...props} />;
}

export interface TabsListProps extends PropsWithChildren {
  className?: string;
}

export function TabsList({ className, children }: TabsListProps) {
  return (
    <TabsPrimitive.List
      className={cn('bg-surface-sunken inline-flex items-center gap-1 rounded-lg p-1', className)}
    >
      {children}
    </TabsPrimitive.List>
  );
}

export interface TabsTriggerProps extends PropsWithChildren {
  value: string;
  disabled?: boolean;
  className?: string;
}

/**
 * TabsTrigger — renders as a motion.button via Radix asChild.
 *
 * TAP preset: tabs own their hover language (active/inactive states), so only
 * tap compression, no hover scale.
 */
const MotionButton = motion.create('button');

export function TabsTrigger({ value, disabled, className, children }: TabsTriggerProps) {
  const tapPreset = useTapPreset(disabled);

  return (
    <TabsPrimitive.Trigger value={value} disabled={disabled} asChild>
      <MotionButton
        type="button"
        className={cn(
          'text-ink-muted inline-flex h-9 items-center justify-center rounded-lg px-4 text-sm font-medium transition-colors',
          'hover:bg-surface-sunken',
          'data-[state=active]:bg-accent-soft data-[state=active]:text-ink',
          'focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none',
          DISABLED_CUSTOM,
          className,
        )}
        {...tapPreset}
      >
        {children}
      </MotionButton>
    </TabsPrimitive.Trigger>
  );
}

export interface TabsContentProps extends PropsWithChildren {
  value: string;
  className?: string;
}

export function TabsContent({ value, className, children }: TabsContentProps) {
  return (
    <TabsPrimitive.Content
      value={value}
      className={cn(
        'focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
        className,
      )}
    >
      {children}
    </TabsPrimitive.Content>
  );
}
