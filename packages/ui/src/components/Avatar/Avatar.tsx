'use client';

import { Avatar as AvatarPrimitive } from 'radix-ui';

import { cn } from '../../lib/cn.ts';
import { getInitials } from '../../lib/initials.ts';

/**
 * Avatar — user image with initials fallback.
 *
 * Radix Avatar with Image → Fallback flow: attempts to load the image; on
 * error or while loading, shows initials derived from the `name` prop.
 *
 * SIZE VARIANTS: sm / md / lg, circular.
 *
 * OPTIONAL GOLD RING: `ring` boolean prop adds a 2px --cal-gold ring offset
 * from the image (gold informs; it must never look interactive). Maya's avatar
 * gets the ring.
 *
 * INITIALS FALLBACK: Derived via getInitials(name) — first letter of first
 * word + first letter of last word, uppercased. Single-word names give one
 * letter. Empty/whitespace names render a styled empty circle (no crash).
 *
 * NO MOTION: An avatar is not an action. If it becomes a trigger, the trigger
 * owns the press.
 */

const AVATAR_SIZE = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
} as const;

export interface AvatarProps {
  /** Image URL. Falls back to initials on error or while loading. */
  src?: string;
  /** Alt text for the image. */
  alt?: string;
  /** Name for deriving initials fallback. */
  name: string;
  /** Size variant. */
  size?: keyof typeof AVATAR_SIZE;
  /** Show a 2px gold ring around the avatar. */
  ring?: boolean;
  className?: string;
}

export function Avatar({ src, alt, name, size = 'md', ring, className }: AvatarProps) {
  const initials = getInitials(name);

  return (
    <AvatarPrimitive.Root
      className={cn(
        'bg-surface-sunken text-ink-muted inline-flex items-center justify-center overflow-hidden rounded-full font-medium',
        AVATAR_SIZE[size],
        ring && 'ring-gold ring-offset-surface ring-2 ring-offset-2',
        className,
      )}
    >
      {src && (
        <AvatarPrimitive.Image src={src} alt={alt || name} className="h-full w-full object-cover" />
      )}
      <AvatarPrimitive.Fallback>{initials}</AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  );
}
