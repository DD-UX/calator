import type { Meta, StoryObj } from '@storybook/react-vite';
import type { DateRange } from 'react-day-picker';
import { useState } from 'react';

import { Calendar } from './Calendar.tsx';

const meta: Meta<typeof Calendar> = {
  component: Calendar,
  parameters: {
    layout: 'centered',
  },
};

export default meta;

type Story = StoryObj<typeof Calendar>;

/**
 * Every dated story is pinned to ONE month and builds its dates out of it.
 *
 * Not a tidiness preference. A story that seeds a date but does not pin the view opens on
 * TODAY's month with everything it wants to demonstrate scrolled off-screen — and it does
 * that silently, because a calendar showing no selection looks exactly like a calendar
 * whose selection is broken. That is not hypothetical: it is how a completely dead
 * selection style survived review here, and how the disabled-dates story spent its whole
 * life rendering zero disabled dates.
 *
 * `defaultMonth` and not `month`, because `month` is the CONTROLLED prop — passing it
 * without `onMonthChange` freezes the view and the nav arrows become decoration.
 */
const DEMO_YEAR = 2026;
const DEMO_MONTH_INDEX = 7;
const DEMO_MONTH = new Date(DEMO_YEAR, DEMO_MONTH_INDEX, 1);

function demoDay(day: number) {
  return new Date(DEMO_YEAR, DEMO_MONTH_INDEX, day);
}

export const Default: Story = {
  render: () => <Calendar />,
};

export const SingleSelection: Story = {
  render: function SingleSelectionStory() {
    const [selected, setSelected] = useState<Date | undefined>(demoDay(15));

    return (
      <Calendar
        mode="single"
        defaultMonth={DEMO_MONTH}
        selected={selected}
        onSelect={setSelected}
      />
    );
  },
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const RangeSelection: Story = {
  render: function RangeSelectionStory() {
    const [selected, setSelected] = useState<DateRange | undefined>({
      from: demoDay(10),
      to: demoDay(17),
    });

    // Half-open `[checkIn, checkOut)`: the difference IS the night count, with no `+ 1`.
    const nights =
      selected?.from && selected.to
        ? Math.round((selected.to.getTime() - selected.from.getTime()) / MS_PER_DAY)
        : 0;

    return (
      <div className="flex flex-col gap-4">
        {/*
          Pinned to the month the seeded range lives in. Without it the story opens on
          today's month and the selection is off-screen — a range story that shows no
          range, which is exactly how a broken selection went unnoticed once already.
        */}
        <Calendar
          mode="range"
          defaultMonth={DEMO_MONTH}
          selected={selected}
          onSelect={setSelected}
        />
        {selected?.from && (
          <p className="text-ink-muted text-sm">
            {selected.to
              ? `${selected.from.toLocaleDateString()} – ${selected.to.toLocaleDateString()} · ${nights} ${nights === 1 ? 'night' : 'nights'}`
              : `Check-in: ${selected.from.toLocaleDateString()}`}
          </p>
        )}
        <p className="text-ink-muted max-w-sm text-xs">
          Both chosen dates carry the accent fill; the nights between them are the softer wash.
          Ranges are half-open `[checkIn, checkOut)`, so the checkout day is a boundary rather than
          a booked night — which is what the night count above says, and why it has no `+ 1`.
        </p>
      </div>
    );
  },
};

export const WithDisabledDates: Story = {
  render: function DisabledDatesStory() {
    const [selected, setSelected] = useState<DateRange | undefined>();

    const disabledDates = [
      demoDay(5),
      demoDay(12),
      demoDay(19),
      demoDay(26),
      { from: demoDay(14), to: demoDay(16) },
    ];

    return (
      <div className="flex flex-col gap-4">
        <Calendar
          mode="range"
          defaultMonth={DEMO_MONTH}
          selected={selected}
          onSelect={setSelected}
          disabled={disabledDates}
        />
        <p className="text-ink-muted max-w-sm text-sm">
          Disabled dates are non-selectable and announced as unavailable. These typically represent
          already-booked nights or blocked-off periods.
        </p>
      </div>
    );
  },
};

export const Today: Story = {
  render: function TodayStory() {
    const [selected, setSelected] = useState<Date | undefined>();

    return (
      <div className="flex flex-col gap-4">
        <Calendar mode="single" selected={selected} onSelect={setSelected} />
        <p className="text-ink-muted max-w-sm text-sm">
          Today is marked with a ring rather than a fill, so that “this is today” and “you picked
          this” stay two separate channels — pick today and the accent fill lands inside the ring
          instead of fighting it. The only story here that is deliberately NOT pinned to a fixed
          month, because today is the whole subject.
        </p>
      </div>
    );
  },
};

export const MultipleMonths: Story = {
  render: function MultipleMonthsStory() {
    const [selected, setSelected] = useState<DateRange | undefined>();

    return <Calendar mode="range" selected={selected} onSelect={setSelected} numberOfMonths={2} />;
  },
};

/**
 * The regression this story exists to catch: a calendar in a container far wider than it is.
 *
 * The booking sheet below `lg` is as wide as the window, and the calendar used to fill it —
 * a 252px grid pinned to the left of a 1000px box, with `nav` (absolutely positioned across
 * the root) throwing the two chevrons out to the far edges, several hundred pixels from the
 * month they page. The frame is what makes it visible: in a centered story with no container
 * the bug cannot appear at all, which is exactly why it shipped.
 *
 * The border is the container, not the component. If the calendar is not sized to its own
 * grid and centered inside that border, this has regressed.
 */
export const InAWideContainer: Story = {
  parameters: { layout: 'padded' },
  render: function InAWideContainerStory() {
    const [selected, setSelected] = useState<DateRange | undefined>();

    return (
      <div className="border-border-subtle w-full max-w-4xl rounded-lg border border-dashed p-4">
        <Calendar
          mode="range"
          defaultMonth={DEMO_MONTH}
          selected={selected}
          onSelect={setSelected}
        />
      </div>
    );
  },
};

export const WithFooter: Story = {
  render: function WithFooterStory() {
    const [selected, setSelected] = useState<DateRange | undefined>({
      from: demoDay(10),
      to: demoDay(17),
    });

    // `round`, not `ceil`. A range that crosses a DST boundary is 7.04 or 6.96 days of real
    // elapsed time, and `ceil` turns the first of those into 8 nights — an off-by-one that
    // only appears twice a year and lands on the number the guest is billed for.
    const nights =
      selected?.from && selected?.to
        ? Math.round((selected.to.getTime() - selected.from.getTime()) / MS_PER_DAY)
        : 0;

    return (
      <div className="flex flex-col gap-4">
        <Calendar
          mode="range"
          defaultMonth={DEMO_MONTH}
          selected={selected}
          onSelect={setSelected}
        />
        <div className="bg-surface-raised rounded-md p-4">
          {selected?.from && selected?.to ? (
            <div className="flex flex-col gap-1">
              <p className="text-ink text-sm font-medium">Selected Stay</p>
              <p className="text-ink-muted text-sm">
                {selected.from.toLocaleDateString()} – {selected.to.toLocaleDateString()}
              </p>
              <p className="text-ink-muted text-sm">
                {nights} {nights === 1 ? 'night' : 'nights'}
              </p>
            </div>
          ) : (
            <p className="text-ink-muted text-sm">Select check-in and check-out dates</p>
          )}
        </div>
      </div>
    );
  },
};

export const DisabledBefore: Story = {
  render: function DisabledBeforeStory() {
    const [selected, setSelected] = useState<DateRange | undefined>();
    const today = new Date();

    return (
      <div className="flex flex-col gap-4">
        <Calendar
          mode="range"
          selected={selected}
          onSelect={setSelected}
          disabled={{ before: today }}
        />
        <p className="text-ink-muted max-w-sm text-sm">
          All dates before today are disabled — you cannot book stays in the past.
        </p>
      </div>
    );
  },
};

export const CustomStartMonth: Story = {
  render: function CustomStartMonthStory() {
    const [selected, setSelected] = useState<DateRange | undefined>();

    return (
      <Calendar
        mode="range"
        selected={selected}
        onSelect={setSelected}
        defaultMonth={new Date(2026, 11, 1)}
      />
    );
  },
};
