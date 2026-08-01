import type { HTMLAttributes, PropsWithChildren } from 'react';

import type { StayTypeColorKeyType } from '../../constants/stay-type-colors.ts';
import { STAY_TYPE_COLOR } from '../../constants/stay-type-colors.ts';
import { cn } from '../../lib/cn.ts';

/**
 * Badge component — non-interactive status/category indicator.
 *
 * VARIANTS:
 * - neutral: default informational badge
 * - accent: teal-branded information
 * - success: positive status
 * - warning: cautionary status
 * - danger: error or critical status
 * - gold: price/rating emphasis (the reason gold exists in the color grammar)
 *
 * NON-INTERACTIVE BY DESIGN:
 * Badges are purely presentational — no hover, no press, no focus ring. They
 * are <span> elements that communicate state or category at a glance. If a
 * badge-shaped thing needs to be clickable, it is a Button with size="sm" and
 * badge-like styling, not this component.
 */

/**
 * Every variant that paints a background names its own foreground, per the color
 * grammar — but note that `gold` reaches for `text-gold-ink`, not `text-gold`.
 * Badge text is small text, so it owes 4.5:1; `--cal-gold` over `--cal-gold-soft`
 * pays 3.03:1. Gold keeps its brightness where it is a glyph (the stars) and hands
 * text duty to the darker sibling. See the token comments in `theme.css`.
 */
const BADGE_VARIANT = {
  neutral: 'bg-surface-raised text-ink border border-border',
  accent: 'bg-accent-soft text-accent border border-accent/20',
  success: 'bg-success/10 text-success border border-success/20',
  warning: 'bg-warning/10 text-warning border border-warning/20',
  danger: 'bg-danger/10 text-danger border border-danger/20',
  gold: 'bg-gold-soft text-gold-ink border border-gold/20',
} as const;

export interface BadgeProps extends PropsWithChildren, HTMLAttributes<HTMLSpanElement> {
  variant?: keyof typeof BADGE_VARIANT;
  /**
   * Stay-type color coding — decorative classification only.
   *
   * When `stayType` is provided, the variant prop is ignored and the badge renders
   * with the type-specific color pair. This is a separate path rather than adding
   * four new variants because the stay types are a domain concern that the design
   * system knows nothing about — it just knows how to paint keyed strings.
   */
  stayType?: StayTypeColorKeyType;
}

export function Badge({
  variant = 'neutral',
  stayType,
  className,
  children,
  ...props
}: BadgeProps) {
  const colorClasses = stayType !== undefined ? STAY_TYPE_COLOR[stayType] : BADGE_VARIANT[variant];

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium',
        colorClasses,
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
