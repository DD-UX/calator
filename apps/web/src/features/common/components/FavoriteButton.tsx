'use client';

import type { MouseEvent } from 'react';
import { Heart } from 'lucide-react';
import { motion } from 'motion/react';

import type { StayModel } from '@calator/schemas/stay';
import { usePressPreset } from '@calator/ui/components/motion';
import { cn } from '@calator/ui/lib/cn';

import { useFavorites } from '../context/Favorites.context.tsx';

/**
 * The heart. The only place `--cal-heart` is allowed to appear (AGENTS.md, colour
 * grammar) — teal acts, gold informs, the heart loves, and nothing else gets to be red.
 *
 * It sits on top of a stay card, which is itself a link, so the click has to be stopped
 * from reaching the card or favouriting would navigate. `preventDefault` too, not just
 * `stopPropagation`: the card's stretched-link overlay is an anchor, and an anchor's
 * default action does not care whether the event bubbled.
 *
 * State comes from `FavoritesContext`, which is optimistic — the fill flips on click and
 * rolls back with a toast if the write fails. There is deliberately no spinner: a
 * 24-pixel control that swaps itself for a spinner is a flicker, and the optimistic fill
 * already answered the user.
 */

export interface FavoriteButtonProps {
  /**
   * The whole stay, not an id: an optimistic insert has to produce a renderable row on
   * the favorites page, and an id alone would put a blank card there until the next load.
   */
  stay: StayModel;
  className?: string;
}

export function FavoriteButton({ stay, className }: FavoriteButtonProps) {
  const { isFavorite, toggle } = useFavorites();
  const pressPreset = usePressPreset(false);
  const active = isFavorite(stay.id);

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    void toggle(stay);
  }

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      aria-pressed={active}
      // The name says WHICH stay, because a favorites grid is twenty of these and
      // "Save" twenty times tells a screen-reader user nothing about which one is which.
      aria-label={
        active ? `Remove ${stay.name} from favourites` : `Save ${stay.name} to favourites`
      }
      className={cn(
        'bg-surface/80 grid size-9 place-items-center rounded-full backdrop-blur-sm',
        'focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
        className,
      )}
      {...pressPreset}
    >
      <Heart
        className={cn(
          'size-5 transition-colors',
          active ? 'fill-heart text-heart' : 'text-ink-muted',
        )}
        strokeWidth={1.75}
      />
    </motion.button>
  );
}
