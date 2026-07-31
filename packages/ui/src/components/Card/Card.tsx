'use client';

import type { HTMLAttributes, ImgHTMLAttributes, PropsWithChildren } from 'react';
import { motion } from 'motion/react';

import { cn } from '../../lib/cn.ts';
import { ImageWithFallback } from '../ImageWithFallback/ImageWithFallback.tsx';
import { useTapPreset } from '../motion/pressVariants.ts';

/**
 * The workhorse surface — stay listings, booking summaries, review blocks.
 *
 * Depth comes from the surface/page lightness split plus shadow, not from
 * borders in classic; in neon the shadow is a glow. Compound API exports
 * Card (the root), CardMedia, CardHeader, CardBody, CardFooter.
 */

/**
 * Props withheld from every `motion.*`-rendered primitive.
 *
 * The handler names are a TYPE collision: Motion redefines `onDrag`, `onAnimationStart`
 * and friends with its own signatures, so a props type carrying React's versions cannot
 * be spread onto a motion element.
 *
 * `style` is withheld for a different and more deliberate reason. Mechanically,
 * `MotionStyle` is stricter than `CSSProperties` under `exactOptionalPropertyTypes`
 * (`style.x` is `AnyResolvedKeyframe | AnyMotionValue`, never `undefined`), so the two
 * are simply not assignable. But the right response to that is not a cast — it is to
 * notice that an inline `style` prop on a design-system primitive is the hole through
 * which hardcoded colors and radii re-enter a token-only kit. Callers restyle through
 * `className`, which `cn()` merges last and which can only name tokens.
 */
type MotionOmittedProps =
  | 'style'
  | 'onAnimationStart'
  | 'onAnimationEnd'
  | 'onAnimationIteration'
  | 'onDrag'
  | 'onDragStart'
  | 'onDragEnd'
  | 'onDragEnter'
  | 'onDragExit'
  | 'onDragLeave'
  | 'onDragOver'
  | 'onDrop';

export interface CardProps
  extends PropsWithChildren, Omit<HTMLAttributes<HTMLDivElement>, MotionOmittedProps> {
  /**
   * When true, the card is a hover-lifting, keyboard-reachable target.
   * When false, it is inert with no hover state.
   *
   * For clickable cards containing links/buttons: the card itself is NOT a
   * `<button>` (that would nest interactives). Instead, the title contains
   * the real link and the card surfaces a stretched-link overlay
   * (`after:absolute after:inset-0`) so the whole card is clickable while
   * only one thing is in the tab order. This is the standard pattern for
   * listing UIs — commonly done wrong by making the entire card a button.
   */
  interactive?: boolean;
}

export function Card({ interactive = false, className, children, ...props }: CardProps) {
  const tapPreset = useTapPreset(!interactive);

  if (!interactive) {
    return (
      <div className={cn('bg-surface rounded-xl shadow-md', className)} {...props}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      className={cn(
        'bg-surface rounded-xl shadow-md',
        'hover:shadow-lg',
        'focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
        'relative cursor-pointer',
        className,
      )}
      tabIndex={0}
      role="article"
      {...tapPreset}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export interface CardMediaProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'> {
  src: string;
  alt: string;
  /**
   * Apply a scrim gradient over the image for text-over-image legibility.
   * Uses --cal-scrim, which darkens toward the bottom (transparent → semi-opaque).
   */
  scrim?: boolean;
}

/**
 * CardMedia — image surface, composing with ImageWithFallback.
 *
 * Supports an optional scrim overlay using --cal-scrim for text-over-image
 * legibility. When scrim is enabled, text placed over the bottom of the image
 * will be readable against both light and dark images.
 */
export function CardMedia({ src, alt, scrim = false, className, ...props }: CardMediaProps) {
  return (
    <div className="relative overflow-hidden rounded-t-xl">
      <ImageWithFallback
        src={src}
        alt={alt}
        className={cn('h-full w-full object-cover', className)}
        {...props}
      />
      {/*
        `data-scrim` is a named hook, not decoration. The scrim is invisible to assistive
        tech and carries no text, so the only other ways to find it are `aria-hidden` —
        which matches every decorative element on the page, including the image's own
        loading placeholder — or its class string, which couples the test to styling.
      */}
      {scrim && (
        <div
          data-scrim=""
          className="pointer-events-none absolute inset-0"
          style={{ backgroundImage: 'var(--cal-scrim)' }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

export interface CardHeaderProps extends PropsWithChildren, HTMLAttributes<HTMLElement> {}

/**
 * CardHeader — the title/metadata region at the top of the card body.
 */
export function CardHeader({ className, children, ...props }: CardHeaderProps) {
  return (
    <header className={cn('px-4 pt-4', className)} {...props}>
      {children}
    </header>
  );
}

export interface CardBodyProps extends PropsWithChildren, HTMLAttributes<HTMLElement> {}

/**
 * CardBody — the main content region.
 */
export function CardBody({ className, children, ...props }: CardBodyProps) {
  return (
    <div className={cn('px-4 py-3', className)} {...props}>
      {children}
    </div>
  );
}

export interface CardFooterProps extends PropsWithChildren, HTMLAttributes<HTMLElement> {}

/**
 * CardFooter — the actions/metadata region at the bottom.
 */
export function CardFooter({ className, children, ...props }: CardFooterProps) {
  return (
    <footer className={cn('px-4 pb-4', className)} {...props}>
      {children}
    </footer>
  );
}
