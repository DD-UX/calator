import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { StayDetailsGallery } from './StayDetailsGallery.tsx';

const IMAGES = ['https://example.com/1.jpg', 'https://example.com/2.jpg'];

/**
 * Drag the current image by `distance` pixels and let go.
 *
 * Hand-built `MouseEvent`s rather than `fireEvent.pointerDown(el, { clientX })`, which
 * looks like it does the same thing and does not: jsdom has no `PointerEvent`, so the
 * init object's `clientX` is dropped on the floor and the handler reads `undefined`.
 * Every distance then measures as NaN, and a suite written that way agrees with itself
 * about a gesture nobody performed. `MouseEvent` is a real jsdom constructor that carries
 * the coordinate, and React listens on the native event type, so `pointerdown` dispatched
 * this way reaches `onPointerDown` with the number intact.
 */
function swipe(element: HTMLElement, distance: number) {
  const options = { bubbles: true, cancelable: true };

  fireEvent(element, new MouseEvent('pointerdown', { ...options, clientX: 200 }));
  fireEvent(element, new MouseEvent('pointerup', { ...options, clientX: 200 + distance }));
}

/** The nth clickable image in the grid — 0 is the featured one, the rest are thumbnails. */
function galleryTrigger(position: number): HTMLElement {
  const trigger = screen.getAllByRole('button')[position];

  if (!trigger) throw new Error(`No gallery image at position ${position}`);

  return trigger;
}

/**
 * The element a swipe is performed on: the box the lightbox image sits in.
 *
 * Reached through the image because the box has no role and no text of its own. It
 * survives every step through the carousel, so callers capture it once.
 */
function lightboxStage(): HTMLElement {
  const stage = screen.getByAltText('Test Stay - image 1').parentElement;

  if (!stage) throw new Error('The lightbox image is not inside anything to swipe on');

  return stage;
}

describe('StayDetailsGallery', () => {
  it('renders nothing when images array is empty', () => {
    // WHY: A stay with no images should not show a broken gallery.
    const { container } = render(<StayDetailsGallery images={[]} name="Test Stay" />);
    expect(container.firstChild).toBeNull();
  });

  it('renders featured image and thumbnails in grid', () => {
    // WHY: Gallery layout is a key visual element; ensure all images are present.
    const images = [
      'https://example.com/1.jpg',
      'https://example.com/2.jpg',
      'https://example.com/3.jpg',
    ];
    render(<StayDetailsGallery images={images} name="Test Stay" />);

    // Featured + 2 thumbnails
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(3);
  });

  it('opens lightbox when an image is clicked', async () => {
    // WHY: The lightbox is the core interaction; verify it opens on click.
    const user = userEvent.setup();
    const images = ['https://example.com/1.jpg', 'https://example.com/2.jpg'];
    render(<StayDetailsGallery images={images} name="Test Stay" />);

    const buttons = screen.getAllByRole('button');
    const firstButton = buttons[0];
    if (!firstButton) throw new Error('No buttons found');
    await user.click(firstButton);

    // Lightbox should now be open with close button
    expect(screen.getByLabelText('Close gallery')).toBeInTheDocument();
  });

  it('closes lightbox when close button is clicked', async () => {
    // WHY: Users must be able to dismiss the lightbox.
    const user = userEvent.setup();
    const images = ['https://example.com/1.jpg'];
    render(<StayDetailsGallery images={images} name="Test Stay" />);

    const buttons = screen.getAllByRole('button');
    const firstButton = buttons[0];
    if (!firstButton) throw new Error('No buttons found');
    await user.click(firstButton);
    const closeButton = screen.getByLabelText('Close gallery');
    await user.click(closeButton);

    // Close button should no longer be in the document (wait for exit animation)
    await waitFor(() => {
      expect(screen.queryByLabelText('Close gallery')).not.toBeInTheDocument();
    });
  });

  it('shows image counter in lightbox', async () => {
    // WHY: The counter helps users navigate multi-image galleries.
    const user = userEvent.setup();
    const images = [
      'https://example.com/1.jpg',
      'https://example.com/2.jpg',
      'https://example.com/3.jpg',
    ];
    render(<StayDetailsGallery images={images} name="Test Stay" />);

    const buttons = screen.getAllByRole('button');
    const firstButton = buttons[0];
    if (!firstButton) throw new Error('No buttons found');
    await user.click(firstButton);

    expect(screen.getByText('1 / 3')).toBeInTheDocument();
  });

  it('gives the lightbox an accessible name', async () => {
    // WHY: `aria-labelledby` pointed at an id that was never rendered, so the surface was
    // announced as "dialog" and nothing else. Queried by role AND name so the assertion
    // fails if the title ever stops being what labels the dialog.
    const user = userEvent.setup();
    render(<StayDetailsGallery images={IMAGES} name="Test Stay" />);

    await user.click(galleryTrigger(0));

    expect(screen.getByRole('dialog', { name: 'Test Stay — image gallery' })).toBeInTheDocument();
  });

  it('returns focus to the image that opened it', async () => {
    // WHY: the default restore was measured leaving focus on `<body>` — a keyboard
    // visitor who closed the lightbox was returned to the top of the document. Focusing
    // the trigger any earlier than `onCloseAutoFocus` does not work either: the trap is
    // mounted for the length of the exit animation and takes focus straight back.
    const user = userEvent.setup();
    render(<StayDetailsGallery images={IMAGES} name="Test Stay" />);

    const thumbnail = galleryTrigger(1);
    await user.click(thumbnail);
    await user.click(screen.getByLabelText('Close gallery'));

    await waitFor(() => expect(thumbnail).toHaveFocus());
  });

  /**
   * A class assertion, which jsdom cannot turn into a colour — but the bug it pins was
   * caught by eye in a browser and measured there, and nothing else in the suite would
   * see it come back.
   *
   * The frame was `bg-ink/95` and the counter `text-surface`. Both invert with the
   * theme, so in neon the frame rendered near-white (oklab lightness 0.93 — brighter
   * than the photograph it framed, in a night-mode app) and the controls sat at 3.30:1
   * in classic. The `overlay` pair is dark-with-light-ink in BOTH themes, measured after
   * at 20.16:1 classic and 17.19:1 neon.
   */
  it('frames the photograph in a surface that stays dark in both themes', async () => {
    const user = userEvent.setup();
    render(<StayDetailsGallery images={IMAGES} name="Test Stay" />);

    await user.click(galleryTrigger(0));

    const frame = screen.getByRole('dialog').firstElementChild;
    expect(frame).toHaveClass('bg-overlay/95');

    // The controls have to belong to the frame, not the theme — `ghost` gives them
    // `text-accent`, which is what measured 3.30:1 on the dark frame.
    expect(screen.getByLabelText('Next image')).toHaveClass('text-overlay-ink');
    expect(screen.getByText('1 / 2')).toHaveClass('text-overlay-ink');
  });

  it('advances on a swipe, and wraps', async () => {
    const user = userEvent.setup();
    render(<StayDetailsGallery images={IMAGES} name="Test Stay" />);

    await user.click(galleryTrigger(0));
    const stage = lightboxStage();

    // Dragging left pulls the next image in, the way a stack of photographs moves under
    // a finger.
    swipe(stage, -120);
    expect(screen.getByText('2 / 2')).toBeInTheDocument();

    // Wraps off the end rather than stopping — asserted here as well as in the helper's
    // own test, because the component is where the two are wired together.
    swipe(stage, -120);
    expect(screen.getByText('1 / 2')).toBeInTheDocument();

    // And the other way, so the test cannot pass on a handler that always goes forward.
    swipe(stage, 120);
    expect(screen.getByText('2 / 2')).toBeInTheDocument();
  });

  it('treats a small drag as a tap and does not move', async () => {
    // WHY: a carousel that advances when you meant to press the close button is worse
    // than one that does not swipe at all — thumbs drift a few pixels while pressing.
    const user = userEvent.setup();
    render(<StayDetailsGallery images={IMAGES} name="Test Stay" />);

    await user.click(galleryTrigger(0));
    swipe(lightboxStage(), -8);

    expect(screen.getByText('1 / 2')).toBeInTheDocument();
  });
});
