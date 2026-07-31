'use client';

// Renders `motion.*` elements and calls `useId` — client features both. See Button.tsx
// for the full story of why an inherited boundary is not a declared one.
import { Star } from 'lucide-react';
import { motion } from 'motion/react';
import { useId } from 'react';

import { cn } from '../../lib/cn.ts';
import { usePressPreset } from '../motion/pressVariants.ts';

/**
 * StarRating component — two modes in one component.
 *
 * THE DECIMAL VS INTEGER SPLIT (a deliberate domain rule):
 * - Individual ratings are integers 1–5 at every layer. A user picking stars
 *   can only choose whole numbers.
 * - Only the `avg_rating` aggregate is a decimal, displayed with one decimal
 *   place and labelled as an average.
 *
 * This split is NOT a bug to be "fixed" by rounding the display or allowing
 * fractional input. The domain says: one person gives 4 stars, another gives 5,
 * the average is 4.3 — and that 4.3 is displayed with partial fill, while the
 * input control only ever emits 1, 2, 3, 4, or 5.
 *
 * MODE 1 — READ-ONLY DISPLAY:
 * Takes a `value` that may be a decimal (e.g. 4.3) and renders gold stars with
 * a partial fill for the fraction. Must expose the number accessibly via
 * `role="img"` and `aria-label` like "Rated 4.3 out of 5". Gold here is
 * informational, which is correct per the color grammar.
 *
 * MODE 2 — INTERACTIVE INPUT:
 * Takes `onChange` and only ever emits integers 1–5. Implemented as a real
 * radio group so it is keyboard-operable with arrow keys and screen-reader
 * correct. Each star is a visually-hidden radio input with a visible label.
 * Interactive stars use `usePressPreset`.
 */

type StarRatingPropsReadOnly = {
  value: number;
  label?: string;
  onChange?: never;
  name?: never;
};

type StarRatingPropsInteractive = {
  value?: number;
  label: string;
  onChange: (rating: number) => void;
  name?: string;
};

type StarRatingPropsType = StarRatingPropsReadOnly | StarRatingPropsInteractive;

export function StarRating({ value, label, onChange, name }: StarRatingPropsType) {
  const id = useId();
  const isInteractive = onChange !== undefined;
  const currentValue = value ?? 0;

  const accessibleLabel =
    label ??
    `Rated ${currentValue.toFixed(1)} out of 5${currentValue !== Math.floor(currentValue) ? ' (average)' : ''}`;

  if (!isInteractive) {
    return (
      <div role="img" aria-label={accessibleLabel} className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => {
          const fill = Math.min(1, Math.max(0, currentValue - star + 1));
          return <StarDisplay key={star} fill={fill} />;
        })}
      </div>
    );
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-ink text-sm font-medium">{label}</legend>
      <div role="radiogroup" aria-label={label} className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((rating) => (
          <StarInput
            key={rating}
            rating={rating}
            name={name ?? id}
            checked={currentValue === rating}
            onChange={() => onChange(rating)}
          />
        ))}
      </div>
    </fieldset>
  );
}

function StarDisplay({ fill }: { fill: number }) {
  const percentage = fill * 100;

  return (
    <div className="relative h-5 w-5">
      <Star className="text-border h-5 w-5" strokeWidth={1.5} />
      <div className="absolute inset-0 overflow-hidden" style={{ width: `${percentage}%` }}>
        <Star className="fill-gold text-gold h-5 w-5" strokeWidth={1.5} />
      </div>
    </div>
  );
}

function StarInput({
  rating,
  name,
  checked,
  onChange,
}: {
  rating: number;
  name: string;
  checked: boolean;
  onChange: () => void;
}) {
  const pressPreset = usePressPreset(false);

  return (
    <label className="relative cursor-pointer">
      {/*
        The `<label>` wraps the input but its only content is an icon, so it
        contributes no accessible name — without this `aria-label` a screen
        reader announces five identical "radio, blank, 3 of 5" options and the
        user has to count. The name is the RATING, not the position, because
        that is what choosing it means.
      */}
      <input
        type="radio"
        name={name}
        value={rating}
        checked={checked}
        onChange={onChange}
        aria-label={`${rating} ${rating === 1 ? 'star' : 'stars'}`}
        className="sr-only"
      />
      <motion.div {...pressPreset}>
        <Star
          className={cn(
            'h-6 w-6 transition-colors',
            checked ? 'fill-gold text-gold' : 'text-border hover:text-gold',
          )}
          strokeWidth={1.5}
        />
      </motion.div>
    </label>
  );
}
