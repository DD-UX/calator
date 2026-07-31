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

export const Default: Story = {
  render: () => <Calendar />,
};

export const SingleSelection: Story = {
  render: function SingleSelectionStory() {
    const [selected, setSelected] = useState<Date | undefined>(new Date(2026, 7, 15));

    return <Calendar mode="single" selected={selected} onSelect={setSelected} />;
  },
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const RangeSelection: Story = {
  render: function RangeSelectionStory() {
    const [selected, setSelected] = useState<DateRange | undefined>({
      from: new Date(2026, 7, 10),
      to: new Date(2026, 7, 17),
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
          defaultMonth={new Date(2026, 7, 1)}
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
      new Date(2026, 7, 5),
      new Date(2026, 7, 12),
      new Date(2026, 7, 19),
      new Date(2026, 7, 26),
      { from: new Date(2026, 7, 14), to: new Date(2026, 7, 16) },
    ];

    return (
      <div className="flex flex-col gap-4">
        <Calendar
          mode="range"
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
        <p className="text-ink-muted text-sm">
          Today’s date is highlighted with a raised surface background.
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

export const WithFooter: Story = {
  render: function WithFooterStory() {
    const [selected, setSelected] = useState<DateRange | undefined>({
      from: new Date(2026, 7, 10),
      to: new Date(2026, 7, 17),
    });

    const nights =
      selected?.from && selected?.to
        ? Math.ceil((selected.to.getTime() - selected.from.getTime()) / (1000 * 60 * 60 * 24))
        : 0;

    return (
      <div className="flex flex-col gap-4">
        <Calendar mode="range" selected={selected} onSelect={setSelected} />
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
