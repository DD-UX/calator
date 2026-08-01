import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { makeStay, makeStayRef } from '~/test/fixtures.ts';

import { ReviewsStayLine } from './ReviewsStayLine.tsx';

describe('ReviewsStayLine', () => {
  it('links the whole line to the stay, thumbnail included', () => {
    // A picture that is not clickable next to a name that is reads as an oversight, and
    // the thumbnail is the part the eye goes to first.
    render(<ReviewsStayLine stay={makeStayRef()} />);

    const link = screen.getByRole('link');

    expect(link).toHaveAttribute('href', '/stays/alfama-tile-house');
    expect(link).toHaveTextContent('Alfama Tile House');
    expect(link).toHaveTextContent('Lisbon, Portugal');
  });

  it('leaves the photo out of the accessible name, so the place is not read twice', () => {
    // The stay's name is already inside this link. An `alt` describing the same place
    // would make a screen reader announce it once for the image and again for the text.
    render(<ReviewsStayLine stay={makeStayRef()} />);

    expect(screen.getByRole('link')).toHaveAccessibleName('Alfama Tile House Lisbon, Portugal');
  });

  /**
   * jsdom lays nothing out, so this can only read back the two classes — and it is worth
   * the assertion anyway, because the bug was invisible everywhere except one breakpoint
   * on one tab. `truncate` was present from the start and never fired: "To review" lays
   * its card out with `items-start` so the button will not stretch, which sizes this link
   * to its content, and a shrink-to-fit box gives a child nothing to overflow. A long stay
   * name ran off the card at 375px while the desktop layout, where the link stretches,
   * looked perfect. The cap is what couples the two.
   *
   * The `sm:` on the ellipsis is asserted for the opposite reason: eliding is what the
   * name does when a button is competing for the row, and on a stacked phone card nothing
   * is competing, so it wraps and stays readable.
   */
  it('caps itself at its container, and only elides where a row makes it necessary', () => {
    render(
      <ReviewsStayLine
        stay={makeStayRef(makeStay({ name: 'The Very Long Dragon Water Tower' }))}
      />,
    );

    const name = screen.getByText('The Very Long Dragon Water Tower');

    expect(screen.getByRole('link')).toHaveClass('max-w-full');
    expect(name).toHaveClass('sm:truncate');
    expect(name).not.toHaveClass('truncate');
  });

  it('escapes a slug rather than pasting it into a path', () => {
    render(<ReviewsStayLine stay={makeStayRef(makeStay({ slug: 'a b/c' }))} />);

    expect(screen.getByRole('link')).toHaveAttribute('href', '/stays/a%20b%2Fc');
  });
});
