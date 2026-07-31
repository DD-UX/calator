'use client';

import type { ComponentProps } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DayPicker } from 'react-day-picker';

import { cn } from '../../lib/cn.ts';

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
 * NO MOTION PRESET, deliberately. `useTapPreset` is the kit's vocabulary for
 * discrete action controls, and this grid renders ~42 of them at once: react-
 * day-picker owns the day markup, so adopting the preset means replacing every
 * cell with a `motion.button` through the `components` override. Forty-two
 * spring animations to express "you tapped one square in a grid" is cost with
 * no signal — the hover/selected/disabled classNames below already say
 * everything a day cell has to say. Feedback here comes from selection, not
 * from scale.
 *
 * Disabled dates are non-selectable; nav buttons get accessible names and focus
 * rings.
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
          // react-day-picker renders an unavailable day as a NATIVE `<button disabled>`,
          // and browsers still fire :hover on disabled elements — so without this override
          // a blocked date lights up under the pointer and reads as bookable.
          //
          // This is deliberately not DISABLED_NATIVE: that constant fills the control with
          // `bg-surface-sunken`, which is right for a standalone button and wrong for a
          // dense grid, where 30 filled cells become the loudest thing on screen. The
          // muting here is carried by the cell (`text-ink-subtle`); what the button owes
          // is only to stop reacting.
          'disabled:cursor-not-allowed disabled:hover:bg-transparent',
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
        // De-emphasis is a COLOR here, never an opacity. `text-ink-muted opacity-50`
        // read as #b4aaa0 on linen — 2.19:1, a WCAG failure — because opacity blends
        // the glyph toward the background and drags contrast down with it. A date the
        // user can still read and still click has to stay legible while receding.
        outside: 'text-ink-subtle',
        // Applied by react-day-picker to the day CELL only when that day is unavailable,
        // so the treatment is unconditional here — no `disabled:`/`aria-disabled:` variant
        // is needed, and the `aria-disabled:` one that used to be here matched nothing:
        // v10 marks the cell with `data-disabled="true"` and the button with the native
        // `disabled` attribute, never with `aria-disabled`.
        disabled: cn('text-ink-subtle', 'hover:bg-transparent', 'cursor-not-allowed'),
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
