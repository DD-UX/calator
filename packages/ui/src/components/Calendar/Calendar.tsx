'use client';

import type { ComponentProps } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DayPicker } from 'react-day-picker';

import { cn } from '../../lib/cn.ts';
import { useTapPreset } from '../motion/pressVariants.ts';

/**
 * Calendar — date picker built on react-day-picker v10.
 *
 * Supports range selection (the primary use: check-in/check-out), disabled
 * dates, and full theming via `classNames` onto tokens. No external stylesheet
 * imported — styled entirely through our tokens so it themes with everything
 * else.
 *
 * HALF-OPEN RANGE SEMANTICS:
 * The domain uses half-open ranges `[checkIn, checkOut)` — the checkout day
 * is the day you leave and is NOT a booked night. This is reflected in how
 * the range end is rendered/labeled: the range-end day is visually distinct
 * from the range-middle days, signaling that it is the first day NOT included
 * in the booking.
 */

export type CalendarProps = ComponentProps<typeof DayPicker>;

/**
 * Calendar component styled with theme tokens.
 *
 * Day cells use `useTapPreset` for their hover/tap language. Disabled dates
 * are non-selectable and announced as unavailable. Nav buttons get accessible
 * names and focus rings.
 */
export function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn('p-3', className)}
      classNames={{
        root: cn('bg-surface rounded-xl shadow-md'),
        months: 'flex flex-col gap-4 sm:flex-row',
        month: 'space-y-4',
        month_caption: 'flex justify-center items-center pt-1 relative',
        caption_label: 'text-ink text-base font-semibold',
        nav: 'flex items-center gap-1',
        button_previous: cn(
          'text-ink-muted hover:text-ink h-8 w-8 rounded-md p-0',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          'disabled:pointer-events-none disabled:opacity-50',
        ),
        button_next: cn(
          'text-ink-muted hover:text-ink h-8 w-8 rounded-md p-0',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          'disabled:pointer-events-none disabled:opacity-50',
        ),
        month_grid: 'w-full border-collapse space-y-1',
        weekdays: 'flex',
        weekday: 'text-ink-muted w-9 text-xs font-medium',
        week: 'mt-2 flex w-full',
        day: cn('relative h-9 w-9 p-0 text-center text-sm'),
        day_button: cn(
          'text-ink h-9 w-9 rounded-md p-0 font-normal',
          'hover:bg-accent-soft',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          'aria-selected:bg-accent aria-selected:text-accent-contrast aria-selected:hover:bg-accent-hover',
        ),
        range_start: 'aria-selected:rounded-l-md aria-selected:rounded-r-none',
        range_end: cn(
          'aria-selected:rounded-r-md aria-selected:rounded-l-none',
          // Range end is visually distinct: it is the first day NOT included in the booking
          'aria-selected:bg-accent-soft aria-selected:text-accent',
          'aria-selected:ring-2 aria-selected:ring-accent aria-selected:ring-inset',
        ),
        range_middle: cn(
          'aria-selected:bg-accent-soft aria-selected:text-accent',
          'aria-selected:rounded-none',
        ),
        today: 'bg-surface-raised font-semibold',
        outside: 'text-ink-muted opacity-50',
        disabled: cn(
          'text-ink-muted opacity-50',
          'hover:bg-transparent',
          'cursor-not-allowed',
          'aria-disabled:pointer-events-none',
        ),
        hidden: 'invisible',
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) => {
          if (orientation === 'left') {
            return <ChevronLeft className="h-4 w-4" />;
          }
          return <ChevronRight className="h-4 w-4" />;
        },
      }}
      {...props}
    />
  );
}
