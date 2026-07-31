import type { ClassValue } from 'clsx';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge class names, last-writer-wins on conflicts.
 *
 * `clsx` flattens the conditionals; `twMerge` then resolves Tailwind conflicts so that
 * `cn('p-2', 'p-4')` is `p-4` rather than both. Without the second step a component's
 * `className` prop cannot reliably override the component's own defaults — the caller
 * passes `p-4`, both classes land, and which one wins is decided by their order in the
 * generated stylesheet rather than by intent.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
