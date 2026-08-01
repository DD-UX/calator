'use client';

import type { PointerEvent as ReactPointerEvent } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import type { StayModel } from '@calator/schemas/stay';
import { Button } from '@calator/ui/components/Button';
import { Dialog, DialogContent, DialogTitle } from '@calator/ui/components/Dialog';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { ImageWithFallback } from '@calator/ui/components/ImageWithFallback';
import { cn } from '@calator/ui/lib/cn';

import { neighbourImages, stepIndex } from '../helpers/gallery.helpers.ts';

/**
 * Stay image gallery with lightbox carousel.
 *
 * Grid layout with a featured image and thumbnails. Click any image → opens a modal
 * carousel that can be driven three ways: arrow keys, the on-screen arrows, and a swipe.
 *
 * FOCUS GOES BACK TO THE PICTURE IT CAME FROM, and it is put there by hand. The default
 * restore was measured leaving focus on `<body>` — a keyboard visitor who closed the
 * lightbox was returned to the top of the document, a whole page above the thumbnail
 * they had been looking at. The trigger is remembered on the way in and focused on the
 * way out, in `onCloseAutoFocus`, which is the first moment the focus trap has let go.
 *
 * Mobile: the featured image alone, with a "View all N photos" badge — the other four are
 * one tap away in the lightbox, which swipes. Desktop: featured + 4 thumbnails in a grid.
 */

/**
 * How far a pointer has to travel before it counts as a swipe rather than a tap.
 *
 * Small enough that a deliberate flick always registers, large enough that the few pixels
 * a thumb drifts while pressing do not. Below this the gesture is treated as a tap and
 * nothing moves — a carousel that advances when you meant to press the close button is
 * worse than one that does not swipe at all.
 */
const SWIPE_THRESHOLD_PX = 48;

/**
 * The treatment for a control sitting on the lightbox frame.
 *
 * The frame is `bg-overlay` — dark in BOTH themes — so its controls cannot take their
 * ink from the theme the way a control on a page does. Measured on the ghost variant
 * they inherit from: classic's teal came out at 3.30:1 against the frame, over the 3:1
 * floor for a UI component by a margin you would not want to defend, and its
 * `hover:bg-accent-soft` painted a pale teal panel under pale teal ink. Neon's magenta
 * fared better at 5.56:1 but is the same mistake with a luckier colour.
 *
 * White-on-dark is also just what a lightbox does: the chevrons are affordances over a
 * photograph, and an accent colour there competes with the picture for the eye.
 *
 * `focus-visible:ring-overlay-ink` for the same reason — a focus ring drawn in a theme
 * colour is a focus ring nobody can find on a near-black frame.
 */
const OVERLAY_CONTROL =
  'text-overlay-ink hover:text-overlay-ink hover:bg-overlay-ink/15 focus-visible:ring-overlay-ink';

/**
 * Ask the browser for the frames either side of this one, now, while nobody is waiting.
 *
 * Module scope rather than a closure inside the component, and it takes `images` as an
 * argument instead of capturing it. A function declared in the body is a new function
 * every render, which the exhaustive-deps rule is right to object to in the keyboard
 * effect below; the alternative was a suppression comment explaining that the objection
 * was harmless. Passing the one thing it reads is smaller than the explanation.
 *
 * HONEST CAVEAT: on the seeded data this buys nothing measurable. Every stay carries
 * exactly five images and the grid above renders all five, so the browser has fetched
 * the lot before the lightbox opens and every neighbour is already in its cache. This
 * earns its place for a stay with more images than the grid shows — the thumbnails stop
 * at four (`slice(1, 5)`), so a sixth image onwards is genuinely unfetched — and the
 * cost of being wrong about that is one cache hit.
 */
function preloadNeighbours(images: StayModel['images'], index: number) {
  for (const src of neighbourImages(images, index)) {
    const image = new Image();
    image.src = src;
  }
}

export interface StayDetailsGalleryProps {
  images: StayModel['images'];
  name: StayModel['name'];
}

export function StayDetailsGallery({ images, name }: StayDetailsGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const swipeStartXRef = useRef<number | null>(null);

  /**
   * Move to an image and warm the ones either side of it.
   *
   * Imperative and at the point of the change rather than in an effect watching the index:
   * the moment the index moves is the moment the neighbours are known, and an effect would
   * only rediscover a render later what this line already has in hand.
   */
  function showImage(index: number) {
    setLightboxIndex(index);
    preloadNeighbours(images, index);
  }

  function openLightbox(index: number, trigger: HTMLButtonElement) {
    triggerRef.current = trigger;
    showImage(index);
    setLightboxOpen(true);
  }

  function closeLightbox() {
    setLightboxOpen(false);
  }

  function goToPrevious() {
    showImage(stepIndex(lightboxIndex, -1, images.length));
  }

  function goToNext() {
    showImage(stepIndex(lightboxIndex, 1, images.length));
  }

  /**
   * Put focus back on the picture that was clicked, once the trap lets go.
   *
   * NOT in `onOpenChange`: the trap is still mounted for the length of the exit
   * animation and pulls focus straight back, so an earlier call is simply undone. This
   * fires when the focus scope unmounts, which is the first moment focus stays put —
   * and `preventDefault()` is what stops the default restore, measured landing on
   * `<body>` and leaving a keyboard visitor at the top of the document, a whole page
   * away from the thumbnail they were looking at.
   */
  function handleCloseAutoFocus(event: Event) {
    if (!triggerRef.current) return;

    event.preventDefault();
    triggerRef.current.focus();
  }

  function handleSwipeStart(event: ReactPointerEvent) {
    swipeStartXRef.current = event.clientX;
  }

  function handleSwipeEnd(event: ReactPointerEvent) {
    const startX = swipeStartXRef.current;
    swipeStartXRef.current = null;

    if (startX === null) return;

    const travelled = event.clientX - startX;

    /*
     * Two positive tests rather than `if (Math.abs(travelled) < THRESHOLD) return`, which
     * looks equivalent and is not: a gesture the browser could not measure makes
     * `travelled` NaN, every comparison against NaN is false, so the early return does
     * NOT fire and the fall-through advances the carousel. "I could not read this
     * gesture" became "next image". Asking each direction to prove itself means an
     * unreadable gesture matches neither branch and nothing moves, which is the only
     * defensible answer.
     *
     * Dragging right pulls the previous image into view, the way a stack of photographs
     * moves under a finger — the content follows the hand, it does not run from it.
     */
    if (travelled >= SWIPE_THRESHOLD_PX) goToPrevious();
    else if (travelled <= -SWIPE_THRESHOLD_PX) goToNext();
  }

  /*
   * Arrow keys, via the one listener the document can have.
   *
   * This is an effect because it is a subscription to something outside React — the
   * sanctioned use — and it delegates to the same two functions the buttons call rather
   * than keeping its own copy of the arithmetic. It used to keep a copy, and the copy is
   * how a keyboard visitor and a mouse visitor end up on different images.
   */
  useEffect(() => {
    if (!lightboxOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

      event.preventDefault();
      setLightboxIndex((previous) => {
        const next = stepIndex(previous, event.key === 'ArrowLeft' ? -1 : 1, images.length);
        preloadNeighbours(images, next);

        return next;
      });
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxOpen, images]);

  if (images.length === 0) {
    return null;
  }

  const featured = images[0] ?? '';
  const thumbnails = images.slice(1, 5);

  return (
    <>
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 gap-2 md:grid-cols-4">
          {/* Featured image */}
          <button
            type="button"
            onClick={(event) => openLightbox(0, event.currentTarget)}
            className="group relative col-span-1 overflow-hidden rounded-xl md:col-span-2 md:row-span-2"
          >
            <ImageWithFallback
              src={featured}
              alt={`${name} - main image`}
              className="aspect-[4/3] h-full w-full object-cover transition-transform group-hover:scale-105"
            />

            {/*
              The count, and the only way to the other four once the thumbnails are hidden.

              A `<span>` and not a nested `<button>` — a button inside a button is invalid
              HTML and browsers recover from it by dropping the inner one. It does not need
              to be a control anyway: the whole photograph is already the trigger, so the
              badge's job is to SAY what pressing it does, and pressing it works wherever
              your thumb lands.

              It also carries its own weight for a screen reader without any aria plumbing.
              A button's accessible name comes from its contents, and contents that are
              `display: none` are excluded from that name — so `md:hidden` means the name is
              "…main image, View all 5 photos" on a phone, where the sentence is true, and
              drops back to "…main image" on desktop, where the four thumbnails are sitting
              right there and the offer would be noise.

              `bg-overlay/70` + `text-overlay-ink` rather than a theme surface: this sits on
              a photograph, and `--cal-overlay` is the one pair that is dark in BOTH themes.
              `--cal-surface` would be near-white in classic and near-black in neon, which is
              a badge that changes from readable to invisible depending on the picture.
            */}
            {images.length > 1 && (
              <span className="bg-overlay/70 text-overlay-ink absolute right-3 bottom-3 rounded-full px-3 py-1.5 text-xs font-medium md:hidden">
                View all {images.length} photos
              </span>
            )}
          </button>

          {/*
            Thumbnails, DESKTOP ONLY.

            They used to inherit `grid-cols-1` on a phone, which stacked all five pictures
            into a 1198px column and pushed the stay's NAME to y=1311 — 1.6 viewports below
            the fold on a 375×812 screen. You scrolled through four photographs of somewhere
            before being told where it was. The mosaic is right at `md`, where the hero and
            the 2×2 share one band and the title lands at y=522, comfortably in view; the
            bug was never the mosaic, it was the collapse.

            `hidden md:block` rather than wrapping them in a container, because a wrapper
            would become the grid item and the four would lose their own cells.
          */}
          {thumbnails.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={(event) => openLightbox(index + 1, event.currentTarget)}
              className="group relative hidden overflow-hidden rounded-xl md:block"
            >
              <ImageWithFallback
                src={image}
                alt={`${name} - image ${index + 2}`}
                className="aspect-[4/3] h-full w-full object-cover transition-transform group-hover:scale-105"
              />
            </button>
          ))}
        </div>
      </div>

      {/* Lightbox carousel */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        {/*
          Wider and taller than the `max-w-6xl` this used to be, and a DEFINITE height
          rather than a minimum. Measured before: a 945×630 photograph inside a 1152×758
          surface — 64px of frame on every side and a `70vh` cap that bound before the
          width did, so the picture was the smallest thing in a window built to show it.
          A definite height is also what lets the stage below say `max-h-full` and mean
          something; against a `min-h` there is no full for it to be a fraction of.
        */}
        <DialogContent className="max-w-[92vw] p-0" onCloseAutoFocus={handleCloseAutoFocus}>
          {/*
            `bg-overlay`, NOT `bg-ink`. `--cal-ink` is the TEXT colour: in classic it is
            a dark brown that happened to read as a proper darkened room, and in neon it
            is a pale lavender that painted the frame near-white — measured at oklab
            lightness 0.93, brighter than the photograph it was framing, in a night-mode
            theme. `--cal-overlay` is dark in both, because dimming the room is what a
            lightbox is for and that is not a matter of taste.
          */}
          <FlexItem
            direction="col"
            align="center"
            className="bg-overlay/95 relative h-[88vh] w-full"
          >
            {/*
              A dialog with no accessible name is announced as "dialog" and nothing else,
              and this one was: `aria-labelledby` pointed at an element that did not exist.
              The title is `sr-only` because the picture is the whole point of the surface
              and a heading over it would be a caption nobody asked for — but it is a real
              heading in the tree, which is what a screen reader arrives at.
            */}
            <DialogTitle className="sr-only">{`${name} — image gallery`}</DialogTitle>

            {/* Close button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={closeLightbox}
              className={cn('absolute top-4 right-4 z-10', OVERLAY_CONTROL)}
              aria-label="Close gallery"
            >
              <X className="size-6" />
            </Button>

            {/* Previous button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={goToPrevious}
              className={cn('absolute top-1/2 left-4 z-10 -translate-y-1/2', OVERLAY_CONTROL)}
              aria-label="Previous image"
            >
              <ChevronLeft className="size-8" />
            </Button>

            {/* Current image */}
            {/*
              Pointer events rather than touch events: one pair of handlers covers finger,
              stylus and mouse-drag, and the browser normalises the coordinate for all
              three. Touch events would have needed their own branch to say the same thing.
            */}
            {/*
              Asymmetric padding, because the things it has to clear are not symmetric:
              the arrows sit at `left-4`/`right-4` and are `size-8`, the counter sits at
              `bottom-4`, and the top has only the close button in a corner. A single
              `p-16` paid the widest gutter on all four sides — 64px of frame above a
              picture with nothing above it to avoid.

              `min-h-0` because a flex child's default `min-height: auto` refuses to
              shrink below its content, which would let a tall image push past the 88vh
              instead of fitting inside it — and then `max-h-full` on the image below has
              a real box to be a fraction of.
            */}
            <div
              onPointerDown={handleSwipeStart}
              onPointerUp={handleSwipeEnd}
              className="flex min-h-0 w-full flex-1 items-center justify-center px-4 pt-6 pb-14 sm:px-20 sm:pt-10 sm:pb-16"
            >
              {/*
                `draggable={false}` IS THE SWIPE, on anything with a mouse.

                An `<img>` is natively draggable, and the native drag is what the browser
                starts the moment a press turns into a movement across one. Measured on the
                sequence a real drag produces: `pointerdown` → `mousedown` → `dragstart` →
                and then nothing. No `pointerup` is ever delivered, so `handleSwipeEnd`
                never runs, the distance is never measured, and the carousel sits on the
                image it was already showing while a translucent ghost of the photograph
                follows the cursor around the page.

                The comment above claims one pair of handlers covers "finger, stylus and
                mouse-drag". Two of those three were true: touch and pen do not start the
                native image drag, which is exactly why this survived both a unit test built
                on synthetic pointer events and a manual pass on a phone. Turning the native
                drag off is what makes the third one true as well.
              */}
              <ImageWithFallback
                src={images[lightboxIndex] ?? ''}
                alt={`${name} - image ${lightboxIndex + 1}`}
                draggable={false}
                className="max-h-full max-w-full object-contain select-none"
              />
            </div>

            {/* Next button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={goToNext}
              className={cn('absolute top-1/2 right-4 z-10 -translate-y-1/2', OVERLAY_CONTROL)}
              aria-label="Next image"
            >
              <ChevronRight className="size-8" />
            </Button>

            {/* Image counter */}
            {/*
              `text-overlay-ink` pairs with the frame's `bg-overlay` — the kit's rule that
              a variant painting a background owns its foreground. It used to be
              `text-surface`, which is near-white in classic and DARK NAVY in neon: on a
              frame that is now dark in both themes, that counter would have vanished.
            */}
            <p className="text-overlay-ink absolute bottom-4 left-1/2 -translate-x-1/2 text-sm">
              {lightboxIndex + 1} / {images.length}
            </p>
          </FlexItem>
        </DialogContent>
      </Dialog>
    </>
  );
}
