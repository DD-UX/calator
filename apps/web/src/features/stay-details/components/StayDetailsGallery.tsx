'use client';

import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import React, { useState } from 'react';

import type { StayModel } from '@calator/schemas/stay';
import { Button } from '@calator/ui/components/Button';
import { Dialog, DialogContent } from '@calator/ui/components/Dialog';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { ImageWithFallback } from '@calator/ui/components/ImageWithFallback';

/**
 * Stay image gallery with lightbox carousel.
 *
 * Grid layout with a featured image and thumbnails. Click any image → opens a
 * keyboard-navigable modal carousel (arrows move, Escape closes). Focus returns to
 * the thumbnail that opened it (AGENTS.md requirement).
 *
 * Mobile: single column. Desktop: featured + 4 thumbnails in a grid.
 */

export interface StayDetailsGalleryProps {
  images: StayModel['images'];
  name: StayModel['name'];
}

export function StayDetailsGallery({ images, name }: StayDetailsGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  function openLightbox(index: number) {
    setLightboxIndex(index);
    setLightboxOpen(true);
  }

  function closeLightbox() {
    setLightboxOpen(false);
  }

  function goToPrevious() {
    setLightboxIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  }

  function goToNext() {
    setLightboxIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  }

  // Keyboard nav in the lightbox (handled via global listener)
  React.useEffect(() => {
    if (!lightboxOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setLightboxIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setLightboxIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxOpen, images.length]);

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
            onClick={() => openLightbox(0)}
            className="group relative col-span-1 overflow-hidden rounded-xl md:col-span-2 md:row-span-2"
          >
            <ImageWithFallback
              src={featured}
              alt={`${name} - main image`}
              className="aspect-[4/3] h-full w-full object-cover transition-transform group-hover:scale-105"
            />
          </button>

          {/* Thumbnails */}
          {thumbnails.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() => openLightbox(index + 1)}
              className="group relative overflow-hidden rounded-xl"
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
        <DialogContent className="max-w-6xl p-0">
          <FlexItem
            direction="col"
            align="center"
            justify="center"
            className="bg-ink/95 relative min-h-[80vh]"
          >
            {/* Close button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={closeLightbox}
              className="absolute top-4 right-4 z-10"
              aria-label="Close gallery"
            >
              <X className="size-6" />
            </Button>

            {/* Previous button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={goToPrevious}
              className="absolute top-1/2 left-4 z-10 -translate-y-1/2"
              aria-label="Previous image"
            >
              <ChevronLeft className="size-8" />
            </Button>

            {/* Current image */}
            <div className="flex h-full w-full items-center justify-center p-16">
              <ImageWithFallback
                src={images[lightboxIndex] ?? ''}
                alt={`${name} - image ${lightboxIndex + 1}`}
                className="max-h-[70vh] w-auto max-w-full object-contain"
              />
            </div>

            {/* Next button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={goToNext}
              className="absolute top-1/2 right-4 z-10 -translate-y-1/2"
              aria-label="Next image"
            >
              <ChevronRight className="size-8" />
            </Button>

            {/* Image counter */}
            <p className="text-surface absolute bottom-4 left-1/2 -translate-x-1/2 text-sm">
              {lightboxIndex + 1} / {images.length}
            </p>
          </FlexItem>
        </DialogContent>
      </Dialog>
    </>
  );
}
