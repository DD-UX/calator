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
 * The domain uses half-open ranges `[checkIn, checkOut)` — the checkout day is
 * the day you leave and is NOT a booked night. Both ENDPOINTS are painted the
 * same accent, because they are the two dates the user chose and both are live
 * drag handles; the nights between them are the softer wash. The fact that the
 * end is a boundary rather than a night is carried by the night count next to
 * the grid, not by dimming a date the user deliberately picked.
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
        /**
         * `w-fit mx-auto`: A CALENDAR HAS AN INTRINSIC SIZE AND SHOULD NOT BE STRETCHED.
         *
         * A month is seven columns of `w-9` — about 252px, whatever the container is. With
         * the root left to fill its parent, everything inside kept its real width and sat
         * flush left in the leftover space, and `nav` (which is `absolute inset-x-0`, so it
         * spans whatever the root spans) threw the two chevrons out to the far edges. In the
         * full-width sheet the phone and tablet open, that put "next month" roughly 700px
         * away from the month it advances, with a field of empty surface between them.
         *
         * Sizing to content fixes both halves at once: the grid is the width of the grid,
         * and the nav can only be as wide as the grid, so the arrows land back on the ends
         * of the caption row where they belong. `mx-auto` then centers the whole instrument
         * in whatever it was given — in a narrow side panel that is a no-op, and in a wide
         * sheet it is the difference between a considered layout and an accident.
         */
        root: cn('bg-surface mx-auto w-fit rounded-xl shadow-md'),
        /**
         * The nav is a SIBLING of the months in v10, not a child of the caption —
         * react-day-picker's own stylesheet is what lifts it onto the header row, and
         * this component deliberately imports no stylesheet so that nothing but our
         * tokens can paint it. Skipping the sheet means also taking on the two rules
         * it was doing for us: the months box becomes the positioning context, and
         * the nav is pinned across the top of it. Without this the arrows drop out to
         * their static position and float beside the grid.
         *
         * `justify-between` rather than a gap, so the arrows flank the centered month
         * label — and keep flanking the whole component when `sm:flex-row` puts two
         * months side by side.
         */
        months: 'relative flex flex-col gap-4 sm:flex-row',
        month: 'space-y-4',
        month_caption: 'flex h-8 items-center justify-center',
        caption_label: 'text-ink text-base font-semibold',
        nav: 'absolute inset-x-0 top-0 flex h-8 items-center justify-between',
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
        // `group` so the button below can react to the CELL's state — see `selected`.
        day: cn('group relative h-9 w-9 p-0 text-center text-sm'),
        day_button: cn(
          'text-ink h-9 w-9 rounded-md p-0 font-normal',
          'hover:bg-accent-soft',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          // Selection is painted by the CELL, not here, so the button gets out of the
          // way of it. `text-inherit` is what lets the cell's ink reach the number:
          // an inherited color always loses to a declaration on the element itself,
          // so leaving `text-ink` asserted would keep the glyph brown on teal. And
          // hover goes transparent because the day is already selected — washing
          // `accent-soft` over a filled cell only makes it look like it deselected.
          'group-data-[selected=true]:text-inherit group-data-[selected=true]:hover:bg-transparent',
          // react-day-picker renders an unavailable day as a NATIVE `<button disabled>`,
          // and browsers still fire :hover on disabled elements — so without this override
          // a blocked date lights up under the pointer and reads as bookable.
          //
          // This is deliberately not DISABLED_NATIVE: that constant fills the control with
          // `bg-surface-sunken`, which is right for a standalone button and wrong for a
          // dense grid, where 30 filled cells become the loudest thing on screen. The
          // muting is carried by the cell (`text-ink-subtle`); what the button owes is to
          // stop reacting AND to get out of the way of the cell's ink.
          //
          // That second half is `text-inherit`, and it is not optional: an inherited colour
          // always loses to a declaration on the element itself, so the `text-ink` asserted
          // above kept the numeral at full strength and a blocked date read as bookable
          // regardless of what the cell said. Exactly the mistake `selected` makes below,
          // for exactly the same reason — hence the same shape of fix, keyed on the cell's
          // `data-disabled` rather than on the button's native `:disabled`, so that ONE
          // element owns colour for a day and the button never competes with it.
          'group-data-[disabled=true]:text-inherit',
          'disabled:cursor-not-allowed disabled:hover:bg-transparent',
        ),
        /**
         * Selection lives on the CELL because that is the only element v10 marks:
         * `aria-selected="true"` and `data-selected="true"` land on the `<td>`, and
         * the `<button>` inside gets neither. These rules used to sit on `day_button`
         * behind `aria-selected:`, where they matched nothing at all — selecting a
         * date changed the accessible name and not one pixel. Same shape of bug as
         * the `aria-disabled:` one noted below; v10 moved day state onto the cell.
         *
         * The four keys below form a specificity ladder, because react-day-picker
         * concatenates them onto one element and CSS source order between two
         * utilities is not something to bet on:
         *
         *   `today`      (0,1,0) — a ring, so it never competes for background-color
         *   `selected`   (0,1,0) — the fill
         *   `range_*`    (0,2,0) — `aria-selected:` compiles to `&[aria-selected]`,
         *                          which outranks the plain class and so reliably
         *                          overrides the fill for the middle and the end
         */
        selected: 'bg-accent text-accent-contrast rounded-md',
        range_start: 'aria-selected:rounded-l-md aria-selected:rounded-r-none',
        // BOTH endpoints carry the accent fill inherited from `selected` — the two dates
        // the user actually chose are the two the eye should find, and making the end
        // quieter than the start read as a weaker, half-committed selection. So the only
        // thing this key does is square off the inner corner.
        //
        // The half-open `[checkIn, checkOut)` semantics are still communicated, just not
        // by washing out the endpoint: the checkout day is a HANDLE, not a night, and the
        // caption below the grid names it ("Aug 10 – Aug 17 · 7 nights"). Nights are the
        // number the user reasons about, and the count says plainly that the 17th is not
        // one of them. Color is for "you picked this"; the copy is for what it means.
        range_end: 'aria-selected:rounded-r-md aria-selected:rounded-l-none',
        range_middle: cn(
          'aria-selected:bg-accent-soft aria-selected:text-accent',
          'aria-selected:rounded-none',
        ),
        // Today is a ring rather than a fill so that "this is today" and "you picked
        // this" are two different channels. Two backgrounds would both be one class
        // deep and would settle their fight by whichever Tailwind happened to emit
        // last — and on the day the user books today, that fight decides whether the
        // selection is visible at all.
        today: 'ring-border rounded-md font-semibold ring-1 ring-inset',
        // De-emphasis is a COLOR here, never an opacity. `text-ink-muted opacity-50`
        // read as #b4aaa0 on linen — 2.19:1, a WCAG failure — because opacity blends
        // the glyph toward the background and drags contrast down with it. A date the
        // user can still read and still click has to stay legible while receding.
        //
        // Gated on NOT being selected, and that gate is load-bearing. An outside day is
        // still a real, clickable day — the 31st of last month sits in this month's first
        // row, and it is exactly where "today" lives for the first days of a month. Plain
        // `text-ink-subtle` is (0,1,0), the same weight as `selected`'s
        // `text-accent-contrast`, so which one won came down to Tailwind's emission order:
        // picking that day filled the cell teal and left the numeral muted grey on it.
        //
        // `not-data-selected:` compiles to `&:not([data-selected])`, so this rule simply
        // stops matching once the day is chosen and `selected` is left as the only colour
        // declaration. Deliberately NOT solved by raising `selected` up the ladder — that
        // would force `range_middle` and `range_end` above it in turn, and a four-rung
        // specificity ladder is a thing nobody can safely edit later.
        outside: 'not-data-selected:text-ink-subtle',
        // Applied by react-day-picker to the day CELL only when that day is unavailable,
        // so the treatment is unconditional here — no `disabled:`/`aria-disabled:` variant
        // is needed, and the `aria-disabled:` one that used to be here matched nothing:
        // v10 marks the cell with `data-disabled="true"` and the button with the native
        // `disabled` attribute, never with `aria-disabled`.
        //
        // The rule below exists because muting alone was measured saying two different
        // things in one voice: a night that is SOLD OUT and a square that merely belongs
        // to the previous month both resolved to `text-ink-subtle` — rgb(120,101,87),
        // identical to the pixel. On a page whose entire job is choosing dates, the one
        // fact the grid owes you is which nights you cannot have, and it was announcing
        // that in the same breath as "this box is padding".
        //
        // A line through the numeral is the distinction, and it is deliberately not a
        // second colour: colour in this grid is already carrying selection, range, today
        // and de-emphasis, and a fifth hue would be one more rung on a specificity ladder
        // the comments above are at pains to keep short. It is also the convention every
        // booking site has trained people on, which is worth more here than novelty.
        //
        // Gated on `:not([data-outside])` because an outside day is not making a claim
        // about availability — July's tail is greyed for being July, and striking it
        // through would assert that those nights are taken when the grid simply is not
        // talking about them yet.
        //
        // The decoration is aimed at the BUTTON, not left on the cell, for the same
        // reason `text-inherit` is needed above: `<button>` is an inline-block, and CSS
        // does not propagate text decoration into atomic inline-level descendants. Set on
        // the `<td>` it would paint a line through nothing at all.
        disabled: cn(
          'text-ink-subtle',
          'not-data-outside:[&_button]:line-through',
          'hover:bg-transparent',
          'cursor-not-allowed',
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
