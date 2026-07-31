import type { Meta, StoryObj } from '@storybook/react-vite';

import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from './Sheet.tsx';

const meta: Meta<typeof Sheet> = {
  component: Sheet,
  parameters: {
    layout: 'fullscreen',
  },
};

export default meta;

type Story = StoryObj<typeof Sheet>;

/**
 * Stories render OPEN by default (via `defaultOpen`) so the a11y sweep can
 * audit the overlay.
 */

export const Right: Story = {
  render: () => (
    <Sheet defaultOpen>
      <SheetTrigger className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2">
        Open Sheet (Right)
      </SheetTrigger>
      <SheetContent side="right">
        <SheetClose />
        <SheetHeader>
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription>Refine your search with these options.</SheetDescription>
        </SheetHeader>
        <div className="px-6 py-4">
          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor="filters-price" className="text-ink mb-2 block text-sm font-medium">
                Price Range
              </label>
              <input id="filters-price" type="range" className="w-full" />
            </div>
            <div>
              <label htmlFor="filters-location" className="text-ink mb-2 block text-sm font-medium">
                Location
              </label>
              <select
                id="filters-location"
                className="bg-surface border-border text-ink w-full rounded-md border px-3 py-2"
              >
                <option>Any</option>
                <option>Paris</option>
                <option>Tokyo</option>
                <option>New York</option>
              </select>
            </div>
          </div>
        </div>
        <SheetFooter>
          <button
            type="button"
            className="bg-surface-raised text-ink hover:bg-surface-sunken rounded-md px-4 py-2"
          >
            Reset
          </button>
          <button
            type="button"
            className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2"
          >
            Apply
          </button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
};

export const Left: Story = {
  render: () => (
    <Sheet defaultOpen>
      <SheetTrigger className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2">
        Open Sheet (Left)
      </SheetTrigger>
      <SheetContent side="left">
        <SheetClose />
        <SheetHeader>
          <SheetTitle>Navigation</SheetTitle>
          <SheetDescription>Browse the site from here.</SheetDescription>
        </SheetHeader>
        <div className="px-6 py-4">
          <nav className="flex flex-col gap-2">
            {/* Real paths rather than `href="#"`: a nav link with no destination is
                announced as a link and then goes nowhere, and the placeholder has a
                habit of surviving into production. These are the app's actual routes. */}
            <a href="/" className="text-ink hover:bg-surface-raised rounded-md px-3 py-2">
              Home
            </a>
            <a href="/stays" className="text-ink hover:bg-surface-raised rounded-md px-3 py-2">
              Search
            </a>
            <a href="/bookings" className="text-ink hover:bg-surface-raised rounded-md px-3 py-2">
              My Bookings
            </a>
            <a href="/favorites" className="text-ink hover:bg-surface-raised rounded-md px-3 py-2">
              Favorites
            </a>
          </nav>
        </div>
      </SheetContent>
    </Sheet>
  ),
};

export const Top: Story = {
  render: () => (
    <Sheet defaultOpen>
      <SheetTrigger className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2">
        Open Sheet (Top)
      </SheetTrigger>
      <SheetContent side="top">
        <SheetClose />
        <SheetHeader>
          <SheetTitle>Notification</SheetTitle>
          <SheetDescription>You have new updates.</SheetDescription>
        </SheetHeader>
        <div className="px-6 py-4">
          <p className="text-ink">
            This sheet slides in from the top. It is constrained to a max-height of 90vh and scrolls
            internally if needed.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  ),
};

export const Bottom: Story = {
  render: () => (
    <Sheet defaultOpen>
      <SheetTrigger className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2">
        Open Sheet (Bottom)
      </SheetTrigger>
      <SheetContent side="bottom">
        <SheetClose />
        <SheetHeader>
          <SheetTitle>Details</SheetTitle>
          <SheetDescription>Additional information appears here.</SheetDescription>
        </SheetHeader>
        <div className="px-6 py-4">
          <p className="text-ink">
            This sheet slides in from the bottom, useful for mobile action sheets or detail panels.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  ),
};

export const ScrollableContent: Story = {
  render: () => (
    <Sheet defaultOpen>
      <SheetTrigger className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2">
        Open Scrollable Sheet
      </SheetTrigger>
      <SheetContent side="right">
        <SheetClose />
        <SheetHeader>
          <SheetTitle>Long Content</SheetTitle>
          <SheetDescription>
            When content exceeds the viewport height, the sheet body scrolls internally.
          </SheetDescription>
        </SheetHeader>
        <div className="px-6 py-4">
          <div className="flex flex-col gap-4">
            {Array.from({ length: 30 }, (_, i) => (
              <p key={i} className="text-ink">
                Item {i + 1}: This is sample content to demonstrate scrolling behavior within the
                sheet.
              </p>
            ))}
          </div>
        </div>
        <SheetFooter>
          <button
            type="button"
            className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2"
          >
            Done
          </button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
};

export const MobileFilters: Story = {
  render: () => (
    <div className="min-h-screen p-4">
      <div className="mb-4 flex items-center justify-between">
        {/* `<h1>` is reserved for the brand mark repo-wide, so a page-shaped story
            starts at `<h2>` — the tag is document hierarchy, the size is a token. */}
        <h2 className="text-ink text-2xl font-bold">Search Results</h2>
        <Sheet defaultOpen>
          <SheetTrigger className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2">
            Filters
          </SheetTrigger>
          <SheetContent side="right">
            <SheetClose />
            <SheetHeader>
              <SheetTitle>Filter Stays</SheetTitle>
              <SheetDescription>Narrow down your search.</SheetDescription>
            </SheetHeader>
            <div className="px-6 py-4">
              <div className="flex flex-col gap-6">
                {/*
                  `fieldset`/`legend` rather than a `label`: a label owns exactly ONE
                  control, and both of these groups own several. A floating label above a
                  pair of inputs looks associated and is associated with nothing — the
                  screen reader reads "Min, edit" with no hint that it is a price. Hence
                  the legend for the group and an aria-label per input, because a
                  placeholder is a hint, never a name.
                */}
                <fieldset>
                  <legend className="text-ink mb-2 block text-sm font-medium">
                    Price per night
                  </legend>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      placeholder="Min"
                      aria-label="Minimum price per night"
                      className="bg-surface border-border text-ink w-full rounded-md border px-3 py-2"
                    />
                    <span className="text-ink-muted">to</span>
                    <input
                      type="number"
                      placeholder="Max"
                      aria-label="Maximum price per night"
                      className="bg-surface border-border text-ink w-full rounded-md border px-3 py-2"
                    />
                  </div>
                </fieldset>
                <fieldset>
                  <legend className="text-ink mb-2 block text-sm font-medium">Amenities</legend>
                  <div className="flex flex-col gap-2">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" />
                      <span className="text-ink text-sm">Wi-Fi</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" />
                      <span className="text-ink text-sm">Parking</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" />
                      <span className="text-ink text-sm">Kitchen</span>
                    </label>
                  </div>
                </fieldset>
              </div>
            </div>
            <SheetFooter>
              <button
                type="button"
                className="bg-surface-raised text-ink hover:bg-surface-sunken rounded-md px-4 py-2"
              >
                Clear
              </button>
              <button
                type="button"
                className="bg-accent text-accent-contrast hover:bg-accent-hover rounded-md px-4 py-2"
              >
                Apply Filters
              </button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>
      <p className="text-ink-muted">
        This demonstrates the Sheet as a mobile filter panel — the primary use case.
      </p>
    </div>
  ),
};
