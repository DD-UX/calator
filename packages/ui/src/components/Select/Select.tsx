'use client';

import { Check, ChevronDown } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Select as SelectPrimitive } from 'radix-ui';
import { useId } from 'react';

import type { OverlayOpenProps } from '../overlay/openState.tsx';
import { cn } from '../../lib/cn.ts';
import { DISABLED_CUSTOM } from '../../lib/disabled.ts';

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
 * MOTION — and why the trigger has NONE:
 * The trigger used to carry `useTapPreset`, and the result was a visible wobble.
 * Two reasons, both worth remembering before reaching for a preset again:
 *
 * 1. SCALING A FULL-BLEED CONTROL IS NOT THE SAME GESTURE AS SCALING A PILL.
 *    The presets are tuned for intrinsically-sized controls — a button, a chip,
 *    a heart — where a few percent of scale is a squash you feel at the fingertip.
 *    This trigger is `w-full`: the same few percent moves its left and right
 *    borders in opposite directions across the whole form, and drags its edges
 *    out of alignment with the label above it and any field beside it. What reads
 *    as tactile on a 90px pill reads as the layout flexing on a 400px field.
 *
 * 2. THE SPRING OUTLASTS THE INTERACTION IT IS ACKNOWLEDGING.
 *    Measured on the real component: the press took ~136ms just to reach its
 *    compressed scale and ~320ms to settle, overshooting past its resting size on
 *    the way back. Meanwhile Radix opens the listbox on pointerDOWN — instantly.
 *    So the feedback arrived after the thing it was feedback FOR, and kept moving
 *    behind an open dropdown. A tap preset that finishes after the panel it
 *    announced is noise, not response.
 *
 * The listbox opening is the acknowledgement here; the trigger only needs to
 * confirm the pointer is on it, which `hover:` and `data-[state=open]` do without
 * moving anything. The spring is left untouched for the controls it was tuned
 * for — the bug was the application, not the vocabulary.
 *
 * The CONTENT does animate, but ENTER-ONLY, and NOT with the `forceMount` +
 * `AnimatePresence` shape that Dialog and Sheet use. That shape was tried here and
 * is actively wrong for Select: Radix's `Select.Content` renders its items into a
 * detached `DocumentFragment` while CLOSED, because that is the only way the trigger
 * can display the selected option's label — `ItemText` portals its text up into the
 * trigger's value node, so the items have to exist even when nobody can see them.
 * Gating the content on `open` deletes that fragment, and the trigger of a Select
 * with a value renders EMPTY. The unit test for `value="b"` caught it; a visual check
 * would have too, but only for a select that already had a selection.
 *
 * So Radix keeps mount timing, which means there is no exit animation — a closing
 * menu vanishes. That is the right trade anyway: the panel closes because the user
 * chose something, and the fastest way to confirm a choice is to get out of the way.
 *
 * The content previously carried `animate-in`/`fade-in-0`/`zoom-in-95`, which are
 * `tailwindcss-animate` utilities: a Tailwind v3 plugin that is not installed and
 * has no v4 equivalent in this repo. They compiled to nothing, so the panel just
 * popped. Dead classes look like intent in a diff, which is why they survived review.
 */

export type SelectOptionType = {
  value: string;
  label: string;
  disabled?: boolean;
};

type SelectPropsBase = OverlayOpenProps & {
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
  open,
  defaultOpen,
  onOpenChange,
  ...props
}: SelectPropsType) {
  const id = useId();
  const reducedMotion = useReducedMotion();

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
      {/*
        Every optional prop is spread conditionally rather than passed through — see the
        `value` note below; `exactOptionalPropertyTypes` makes a present-but-undefined
        prop a type error, and for `open` it is a runtime error too: an explicit
        `undefined` flips Radix into controlled-and-closed, so the listbox never opens.
      */}
      <SelectPrimitive.Root
        {...(value === undefined ? {} : { value })}
        {...(onValueChange === undefined ? {} : { onValueChange })}
        {...(open === undefined ? {} : { open })}
        {...(defaultOpen === undefined ? {} : { defaultOpen })}
        {...(onOpenChange === undefined ? {} : { onOpenChange })}
        disabled={disabled}
      >
        <SelectPrimitive.Trigger
          id={id}
          aria-label={props['aria-label']}
          className={cn(
            'border-border bg-surface text-ink inline-flex h-10 w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-base',
            // The whole of the trigger's press feedback, and all it needs: the border
            // picks up the accent under the pointer and stays there while the listbox
            // is open, so the field visibly belongs to the panel below it. Color and
            // border-color are cheap, instant, and move nothing.
            'hover:border-accent data-[state=open]:border-accent transition-colors',
            'focus-visible:ring-ring focus-visible:ring-offset-surface focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
            'data-[placeholder]:text-ink-muted',
            // The chevron points at the panel it opens.
            '[&>span>svg]:transition-transform [&[data-state=open]>span>svg]:rotate-180',
            DISABLED_CUSTOM,
            className,
          )}
        >
          <SelectPrimitive.Value placeholder={placeholder} />
          <SelectPrimitive.Icon>
            <ChevronDown className="h-4 w-4 opacity-50" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>

        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            asChild
            position="popper"
            sideOffset={4}
            className={cn(
              'border-border bg-surface relative z-50 max-h-96 min-w-32 overflow-hidden rounded-lg border shadow-lg',
            )}
          >
            <motion.div
              // Radix computes which corner the panel actually grew from (it flips when
              // there is no room below) and publishes it here, so the zoom always
              // originates at the trigger instead of at the panel's middle.
              style={{ transformOrigin: 'var(--radix-select-content-transform-origin)' }}
              initial={reducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              // A duration, not the spring: this is an appearance, not a press, and an
              // overshoot on a bordered panel is the wobble just removed from the
              // trigger. Faster than Dialog's 0.2s — a menu should beat a modal.
              transition={reducedMotion ? { duration: 0 } : { duration: 0.15 }}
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
            </motion.div>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </div>
  );
}
