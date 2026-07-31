'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@calator/ui/components/Button';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { cn } from '@calator/ui/lib/cn';

/**
 * Pagination controls — prev/next and a page indicator.
 *
 * Why prev/next instead of numbered pages: numbered pagination needs either ALL the
 * pages (which is expensive when there are thousands) or a window around the current
 * one (which needs logic for `1 ... 8 9 10 ... 42`). Prev/next is the cheap, universal
 * shape: it works for any `total` and renders identically whether there are 3 pages or
 * 300. The traveller sees "24 of 142 stays" and taps forward; the current page number
 * is a fact, not a control.
 *
 * Screen-reader announcements: the page indicator is `role="status"`, so a blind user
 * paging through results hears "showing X of Y stays" after each navigation.
 */

export interface StaysPaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export function StaysPagination({
  page,
  pageSize,
  total,
  onPageChange,
  className,
}: StaysPaginationProps) {
  const totalPages = Math.ceil(total / pageSize);
  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, total);

  if (total === 0) return null;

  return (
    <FlexItem align="center" justify="between" gap="md" className={cn('flex-wrap', className)}>
      <p role="status" className="text-ink-muted text-sm">
        Showing {startItem}–{endItem} of {total} {total === 1 ? 'stay' : 'stays'}
      </p>

      <FlexItem align="center" gap="sm">
        <Button
          variant="secondary"
          size="sm"
          disabled={!hasPrev}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
          Prev
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={!hasNext}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </FlexItem>
    </FlexItem>
  );
}
