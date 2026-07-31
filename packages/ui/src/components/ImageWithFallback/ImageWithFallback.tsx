import type { ImgHTMLAttributes } from 'react';
import { useState } from 'react';

import { cn } from '../../lib/cn.ts';

export interface ImageWithFallbackProps extends ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
}

/**
 * Image with deterministic gradient fallback.
 *
 * When the image fails to load (offline, slow network, broken URL), this renders
 * a gradient placeholder derived from the src string. The same src always produces
 * the same gradient, so the UI does not shimmer differently on each render.
 *
 * App-agnostic — takes src and alt, knows nothing about stays or any domain model.
 */
export function ImageWithFallback({ src, alt, className, ...props }: ImageWithFallbackProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  if (hasError || !src) {
    const gradient = generateDeterministicGradient(src);
    return (
      <div
        className={cn('flex items-center justify-center', className)}
        style={{ background: gradient }}
        role="img"
        aria-label={alt}
      />
    );
  }

  return (
    <>
      {!isLoaded && (
        <div
          className={cn('bg-surface-sunken animate-pulse', className)}
          role="img"
          aria-label={`Loading ${alt}`}
        />
      )}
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

/**
 * Generate a deterministic gradient from a string.
 *
 * Hashes the input to produce two theme-token-based colors, ensuring the same
 * string always yields the same gradient and the palette stays within the design
 * system rather than introducing arbitrary hues.
 */
function generateDeterministicGradient(input: string): string {
  const hash = simpleHash(input || '');

  const gradients = [
    'linear-gradient(135deg, var(--cal-accent) 0%, var(--cal-accent-hover) 100%)',
    'linear-gradient(135deg, var(--cal-surface-raised) 0%, var(--cal-surface-sunken) 100%)',
    'linear-gradient(135deg, var(--cal-gold) 0%, var(--cal-gold-soft) 100%)',
    'linear-gradient(135deg, var(--cal-ink-muted) 0%, var(--cal-surface-sunken) 100%)',
    'linear-gradient(135deg, var(--cal-accent-soft) 0%, var(--cal-accent) 100%)',
  ];

  return gradients[hash % gradients.length] as string;
}

/**
 * Simple string hash — deterministic, no crypto needed.
 *
 * Produces a positive integer from any string. The same string always produces
 * the same hash, making gradient selection stable across renders.
 */
function simpleHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}
