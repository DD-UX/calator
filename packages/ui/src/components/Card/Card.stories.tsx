import type { Meta, StoryObj } from '@storybook/react-vite';

import { Card, CardBody, CardFooter, CardHeader, CardMedia } from './Card.tsx';

const meta: Meta<typeof Card> = {
  component: Card,
  parameters: {
    layout: 'padded',
  },
  argTypes: {
    interactive: {
      control: 'boolean',
    },
  },
};

export default meta;

type Story = StoryObj<typeof Card>;

export const Default: Story = {
  render: () => (
    <Card className="max-w-sm">
      <CardHeader>
        <h2 className="text-ink text-xl font-semibold">Simple Card</h2>
      </CardHeader>
      <CardBody>
        <p className="text-ink-muted">
          A basic card with header and body. Depth comes from the surface/page lightness split plus
          shadow, not from borders.
        </p>
      </CardBody>
    </Card>
  ),
};

export const WithMedia: Story = {
  render: () => (
    <Card className="max-w-sm">
      <CardMedia
        src="https://picsum.photos/seed/card-demo/400/240"
        alt="Sample landscape"
        className="aspect-video"
      />
      <CardHeader>
        <h2 className="text-ink text-xl font-semibold">Card with Image</h2>
      </CardHeader>
      <CardBody>
        <p className="text-ink-muted">
          CardMedia composes with ImageWithFallback and supports an optional scrim overlay.
        </p>
      </CardBody>
    </Card>
  ),
};

export const WithScrim: Story = {
  render: () => (
    <Card className="max-w-sm">
      <CardMedia
        src="https://picsum.photos/seed/scrim-demo/400/240"
        alt="Sample with scrim"
        scrim
        className="aspect-video"
      />
      <CardHeader>
        <h2 className="text-ink text-xl font-semibold">Card with Scrim</h2>
      </CardHeader>
      <CardBody>
        <p className="text-ink-muted">
          The scrim darkens the bottom of the image for text-over-image legibility.
        </p>
      </CardBody>
    </Card>
  ),
};

export const WithFooter: Story = {
  render: () => (
    <Card className="max-w-sm">
      <CardMedia
        src="https://picsum.photos/seed/footer-demo/400/240"
        alt="Sample with footer"
        className="aspect-video"
      />
      <CardHeader>
        <h2 className="text-ink text-xl font-semibold">Mountain Retreat</h2>
        <p className="text-ink-muted text-sm">Stunning alpine views</p>
      </CardHeader>
      <CardBody>
        <p className="text-ink-muted">
          A peaceful mountain retreat with breathtaking views and modern amenities.
        </p>
      </CardBody>
      <CardFooter>
        <div className="text-ink flex items-baseline gap-2">
          <span className="text-gold text-2xl font-semibold">$240</span>
          <span className="text-ink-muted text-sm">/ night</span>
        </div>
      </CardFooter>
    </Card>
  ),
};

export const Interactive: Story = {
  render: () => (
    <Card interactive className="max-w-sm">
      <CardMedia
        src="https://picsum.photos/seed/interactive-demo/400/240"
        alt="Interactive card"
        className="aspect-video"
      />
      <CardHeader>
        <h2 className="text-ink text-xl font-semibold">Interactive Card</h2>
      </CardHeader>
      <CardBody>
        <p className="text-ink-muted">
          This card lifts on hover, is keyboard-reachable, and shows a focus ring. Try tabbing to it
          or hovering over it.
        </p>
      </CardBody>
      <CardFooter>
        <div className="text-ink flex items-baseline gap-2">
          <span className="text-gold text-2xl font-semibold">$180</span>
          <span className="text-ink-muted text-sm">/ night</span>
        </div>
      </CardFooter>
    </Card>
  ),
};

export const InteractiveWithLink: Story = {
  render: () => (
    <Card interactive className="max-w-sm">
      <CardMedia
        src="https://picsum.photos/seed/link-demo/400/240"
        alt="Interactive card with link"
        className="aspect-video"
      />
      <CardHeader>
        <h2 className="text-ink text-xl font-semibold">
          {/* A real destination, with navigation suppressed for the story: `href="#"`
              is what the a11y linter objects to and it is right to — the href is the
              part a screen reader and a middle-click both rely on. The preventDefault
              exists only so the Storybook iframe stays on the story. */}
          <a
            href="/stays/sunlit-loft-montmartre"
            className="after:absolute after:inset-0 hover:underline focus:outline-none"
            onClick={(event) => event.preventDefault()}
          >
            Interactive Card with Stretched Link
          </a>
        </h2>
      </CardHeader>
      <CardBody>
        <p className="text-ink-muted">
          The standard pattern: the title contains a real link with a stretched overlay
          (`after:absolute after:inset-0`), so the whole card is clickable while only the link is in
          the tab order. No nested interactives.
        </p>
      </CardBody>
      <CardFooter>
        <div className="text-ink flex items-baseline gap-2">
          <span className="text-gold text-2xl font-semibold">$210</span>
          <span className="text-ink-muted text-sm">/ night</span>
        </div>
      </CardFooter>
    </Card>
  ),
};

export const Inert: Story = {
  render: () => (
    <Card className="max-w-sm">
      <CardMedia
        src="https://picsum.photos/seed/inert-demo/400/240"
        alt="Inert card"
        className="aspect-video"
      />
      <CardHeader>
        <h2 className="text-ink text-xl font-semibold">Inert Card</h2>
      </CardHeader>
      <CardBody>
        <p className="text-ink-muted">
          When `interactive` is false (the default), the card has no hover state and is not
          keyboard-reachable. Use for display-only contexts like booking summaries.
        </p>
      </CardBody>
    </Card>
  ),
};

export const Grid: Story = {
  render: () => (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <Card key={i} interactive>
          <CardMedia
            src={`https://picsum.photos/seed/grid-${i}/400/240`}
            alt={`Grid card ${i + 1}`}
            className="aspect-video"
          />
          <CardHeader>
            <h2 className="text-ink text-xl font-semibold">
              <a
                href={`/stays/stay-listing-${i + 1}`}
                className="after:absolute after:inset-0 hover:underline focus:outline-none"
                onClick={(event) => event.preventDefault()}
              >
                Stay Listing {i + 1}
              </a>
            </h2>
          </CardHeader>
          <CardBody>
            <p className="text-ink-muted">
              A beautiful property with modern amenities and stunning views.
            </p>
          </CardBody>
          <CardFooter>
            <div className="text-ink flex items-baseline gap-2">
              <span className="text-gold text-2xl font-semibold">${120 + i * 30}</span>
              <span className="text-ink-muted text-sm">/ night</span>
            </div>
          </CardFooter>
        </Card>
      ))}
    </div>
  ),
};
