import type { HTMLAttributes, PropsWithChildren } from 'react';

import { cn } from '../../lib/cn.ts';

export const FLEX_DIRECTION = { row: 'flex-row', col: 'flex-col' } as const;
export const FLEX_ALIGN = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
} as const;
export const FLEX_JUSTIFY = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  between: 'justify-between',
} as const;
export const FLEX_GAP = {
  none: 'gap-0',
  xs: 'gap-1',
  sm: 'gap-2',
  md: 'gap-4',
  lg: 'gap-6',
  xl: 'gap-8',
} as const;

export interface FlexItemProps extends PropsWithChildren, HTMLAttributes<HTMLDivElement> {
  direction?: keyof typeof FLEX_DIRECTION;
  align?: keyof typeof FLEX_ALIGN;
  justify?: keyof typeof FLEX_JUSTIFY;
  gap?: keyof typeof FLEX_GAP;
  wrap?: boolean;
  grow?: boolean;
}

export function FlexItem({
  direction = 'row',
  align,
  justify,
  gap,
  wrap,
  grow,
  className,
  ...props
}: FlexItemProps) {
  return (
    <div
      className={cn(
        'flex',
        FLEX_DIRECTION[direction],
        align && FLEX_ALIGN[align],
        justify && FLEX_JUSTIFY[justify],
        gap && FLEX_GAP[gap],
        wrap && 'flex-wrap',
        grow && 'flex-1',
        className,
      )}
      {...props}
    />
  );
}
