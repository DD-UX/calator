'use client';

import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@calator/ui/components/Button';
import { FlexItem } from '@calator/ui/components/FlexItem';
import { Input } from '@calator/ui/components/Input';

import { debounce } from '../helpers/debounce.helpers.ts';

/**
 * The search input — debounced text search with a clear button.
 *
 * DEBOUNCING: the input updates on every keystroke (local state), but the debounced
 * `onSearch` callback fires ~300ms after the last keystroke. A fast typist typing
 * "Lisbon" should not fire five searches; they should fire one, for "Lisbon", 300ms
 * after they stopped typing.
 *
 * WHY THIS IS "APPLIED": unlike the filter panel's draft state, the text search writes
 * to the URL (via the debounced callback) as soon as typing pauses. It is still
 * "applied" rather than "draft" — it is just applied on a timer instead of on a button
 * press. The alternative (a search button beside the field) adds a step for no gain:
 * the debounce already prevents over-fetching.
 */

export interface StaysSearchInputProps {
  value: string;
  onSearch: (q: string) => void;
  className?: string;
}

const DEBOUNCE_DELAY_MS = 300;

export function StaysSearchInput({ value, onSearch, className }: StaysSearchInputProps) {
  const [localValue, setLocalValue] = useState(value);

  const debouncedSearchRef = useRef(
    debounce((q: string) => {
      onSearch(q);
    }, DEBOUNCE_DELAY_MS),
  );

  // Sync local state when the prop changes from outside (e.g. Clear All).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Legitimate sync from prop
    setLocalValue(value);
  }, [value]);

  // Cancel pending search on unmount.
  useEffect(() => {
    const debounced = debouncedSearchRef.current;
    return () => {
      debounced.cancel();
    };
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setLocalValue(newValue);
    debouncedSearchRef.current(newValue);
  };

  const handleClear = () => {
    setLocalValue('');
    debouncedSearchRef.current.cancel();
    onSearch('');
  };

  return (
    <div className={className}>
      <FlexItem align="center" gap="sm" className="relative">
        <Search className="text-ink-muted absolute left-3 h-5 w-5" aria-hidden="true" />
        <Input
          aria-label="Search stays"
          type="text"
          placeholder="Search by name or location..."
          value={localValue}
          onChange={handleChange}
          className="pr-10 pl-10"
        />
        {localValue && (
          <Button
            variant="ghost"
            size="icon"
            onClick={handleClear}
            aria-label="Clear search"
            className="absolute right-1"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </FlexItem>
    </div>
  );
}
