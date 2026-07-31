'use client';

import type { ImgHTMLAttributes } from 'react';
import { useState } from 'react';

import { cn } from '../../lib/cn.ts';
import { generateDeterministicGradient } from '../../lib/gradient.ts';

export interface ImageWithFallbackProps extends ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
}

/**
 * Image with a deterministic gradient fallback.
 *
 * When the image fails to load — offline, a dead URL, a rate-limited placeholder host —
 * this renders a token-based gradient derived from `src`, so the same image always fails
 * to the same colours instead of flickering through a new one on every render.
 *
 * App-agnostic: it takes `src` and `alt` and knows nothing about stays or any other
 * domain model. The gradient itself lives in `lib/gradient.ts` because it is a pure
 * function with no React in it and other placeholders will want it.
 *
 * ACCESSIBILITY — WHO ANNOUNCES WHAT:
 * Exactly one thing in each state is exposed to assistive tech, because a picture is one
 * object no matter how many elements draw it.
 *
 * - Loading: the pulsing block is `aria-hidden`. It used to be `role="img"` with
 *   `aria-label={`Loading ${alt}`}`, which is the seductive-but-wrong choice: it makes a
 *   screen reader announce a decorative rectangle as a picture, reads the alt text twice
 *   over the life of the image, and describes a transient rendering state that sighted
 *   users are never told about either. The placeholder's job is to hold space, and
 *   holding space is a purely visual job.
 * - Error: the gradient block IS the picture as far as the user is concerned, so it takes
 *   `role="img"` and the real `alt` — the user learns what the image was of, which is the
 *   only thing they could have learned from the image anyway.
 * - Loaded: the `<img>` carries its own `alt`, and the placeholder is gone.
 */
export function ImageWithFallback({ src, alt, className, ...props }: ImageWithFallbackProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  if (hasError || !src) {
    return (
      <div
        className={cn('flex items-center justify-center', className)}
        style={{ background: generateDeterministicGradient(src) }}
        role="img"
        aria-label={alt}
      />
    );
  }

  return (
    <>
      {!isLoaded && (
        <div className={cn('bg-surface-sunken animate-pulse', className)} aria-hidden="true" />
      )}
      {/*
        `hidden` rather than `opacity-0`: `display: none` takes the image out of the
        accessibility tree as well as the layout, so while the placeholder is up there is
        exactly one element occupying the space and exactly zero announcing themselves.
        With `opacity-0` the image would still be announced underneath the placeholder and
        both would claim the same box.
      */}
      <img
        src={src}
        alt={alt}
        className={cn(className, !isLoaded && 'hidden')}
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
        {...props}
      />
    </>
  );
}
