'use client';

import { Check, ChevronDown } from 'lucide-react';
import { motion } from 'motion/react';
import { Select as SelectPrimitive } from 'radix-ui';
import { useId } from 'react';

import { cn } from '../../lib/cn.ts';
import { DISABLED_CUSTOM } from '../../lib/disabled.ts';
import { useTapPreset } from '../motion/pressVariants.ts';

/**
 * Select component — a styled dropdown built on Radix UI's Select primitive.
 *
 * ACCESSIBILITY-FIRST DESIGN:
 * Like Input, a label is NOT optional. Every select must have either a visible
 * `label` or an explicit `aria-label`. The type enforces this via a discriminated
 * union.
 *
 * PORTAL THEMING:
 * The dropdown portals to Radix's default, `document.body`, and needs no help
 * doing it: `data-theme` lives on `<html>` in both the app and Storybook, and
 * custom properties inherit down the DOM, so every `--cal-*` token resolves
 * wherever in the document the listbox lands.
 *
 * MOTION:
 * The trigger uses useTapPreset because it owns its own hover language (the
 * ChevronDown icon and background). Items get DISABLED_CUSTOM for [data-disabled].
 */

export type SelectOptionType = {
  value: string;
  label: string;
  disabled?: boolean;
};

type SelectPropsBase = {
  options: SelectOptionType[];
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
};

type SelectPropsType =
  | (SelectPropsBase & { label: string; 'aria-label'?: never })
  | (SelectPropsBase & { label?: never; 'aria-label': string });

export function Select({
  label,
  options,
  value,
  onValueChange,
  placeholder = 'Select...',
  // Defaulted rather than passed through as `boolean | undefined`: Radix types `disabled`
  // as a required-when-present `boolean`, and under `exactOptionalPropertyTypes` an
  // explicit `undefined` is NOT the same as omitting the prop. Defaulting here keeps the
  // prop optional for callers while handing Radix the boolean it asks for.
  disabled = false,
  className,
  ...props
}: SelectPropsType) {
  const id = useId();
  const tapPreset = useTapPreset(disabled);

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-ink text-sm font-medium">
          {label}
        </label>
      )}
      {/*
        `value` and `onValueChange` are spread conditionally, not passed through: Radix
        types them as `value?: string` with no `| undefined`, and under
        `exactOptionalPropertyTypes` a present-but-undefined `value` is a type error. It
        is also a REAL error at runtime — handing Radix an explicit `undefined` value is
        what flips a Select from uncontrolled to controlled-with-no-selection, which is
        the difference between "the user can pick something" and "the user picks and
        nothing happens".
      */}
      <SelectPrimitive.Root
        {...(value === undefined ? {} : { value })}
        {...(onValueChange === undefined ? {} : { onValueChange })}
        disabled={disabled}
      >
        <SelectPrimitive.Trigger
          id={id}
          asChild
          aria-label={props['aria-label']}
          className={cn(
            'border-border bg-surface text-ink inline-flex h-10 w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-base',
            'focus-visible:ring-ring focus-visible:ring-offset-surface focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
            'data-[placeholder]:text-ink-muted',
            DISABLED_CUSTOM,
            className,
          )}
        >
          <motion.button type="button" {...tapPreset}>
            <SelectPrimitive.Value placeholder={placeholder} />
            <SelectPrimitive.Icon>
              <ChevronDown className="h-4 w-4 opacity-50" />
            </SelectPrimitive.Icon>
          </motion.button>
        </SelectPrimitive.Trigger>

        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            className={cn(
              'border-border bg-surface relative z-50 max-h-96 min-w-32 overflow-hidden rounded-lg border shadow-lg',
              'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
            )}
            position="popper"
            sideOffset={4}
          >
            <SelectPrimitive.Viewport className="p-1">
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled ?? false}
                  className={cn(
                    'text-ink relative flex cursor-pointer items-center gap-2 rounded-md px-8 py-2 text-sm outline-none select-none',
                    'focus:bg-accent-soft data-[state=checked]:bg-accent-soft',
                    DISABLED_CUSTOM,
                  )}
                >
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator className="absolute left-2 flex h-4 w-4 items-center justify-center">
                    <Check className="h-4 w-4" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </div>
  );
}
