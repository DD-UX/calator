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

  it('escapes a slug rather than pasting it into a path', () => {
    render(<ReviewsStayLine stay={makeStayRef(makeStay({ slug: 'a b/c' }))} />);

    expect(screen.getByRole('link')).toHaveAttribute('href', '/stays/a%20b%2Fc');
  });
});
