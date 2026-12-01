'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { InputBase } from '@/components/ui/Form';

interface SearchableSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: readonly string[];
  placeholder?: string;
  className?: string;
  id?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  ariaLabel?: string;
  emptyText?: string;
  /** Only options can be committed: typed text that matches none is discarded on blur. */
  strict?: boolean;
}

/**
 * Combobox with typeahead filtering for long option lists (e.g. the 300+
 * Uppsala programmes). Free text is allowed so a programme that is not in the
 * list can still be entered — type "data sci" and pick the match, or type
 * something new and it is committed as-is on blur. With `strict`, only an
 * option can be committed, and a current value that is not one starts the
 * search empty. Keyboard: Up/Down to move, Enter to select, Escape to close.
 */
export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  value,
  onChange,
  options,
  placeholder,
  className = '',
  id,
  disabled = false,
  autoFocus,
  ariaLabel = 'Program options',
  strict = false,
  emptyText = strict
    ? 'No programmes match "{query}". Pick "Other" if yours is not listed.'
    : 'No programmes match "{query}" — you can still use this text.',
}) => {
  const autoId = useId();
  const listboxId = `${id || autoId}-listbox`;
  const inputId = id || autoId;
  // In strict mode a legacy value that is not an option would only block the search.
  const shown = (v: string) => (strict && !options.includes(v) ? '' : v);
  const [query, setQuery] = useState(() => shown(value));
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep the visible text in sync when the committed value changes elsewhere
  // (e.g. a "reset to defaults" action in the parent).
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setQuery(shown(value));
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    const exact = options.filter((o) => o.toLowerCase() === q);
    const partial = options.filter((o) => o.toLowerCase().includes(q));
    return [...exact, ...partial.filter((o) => !exact.includes(o))];
  }, [options, query]);

  const hasActiveMatch =
    filtered.length > 0 &&
    filtered[activeIndex]?.toLowerCase() === query.trim().toLowerCase();

  const commit = (next: string) => {
    setQuery(next);
    onChange(next);
    setOpen(false);
  };

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    setActiveIndex(0);
    setOpen(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActiveIndex((i) => Math.min(i + 1, Math.max(filtered.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (open && filtered[activeIndex]) commit(filtered[activeIndex]);
      else setOpen((o) => !o);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  const handleBlur = () => {
    const typed = query.trim();
    if (strict && typed) {
      const hit = options.find((o) => o.toLowerCase() === typed.toLowerCase());
      if (hit) commit(hit);
      else {
        // Not an option: show the committed value again instead.
        setQuery(shown(value));
        setOpen(false);
      }
      return;
    }
    // Commit typed text so nothing is silently dropped when the user clicks away.
    setQuery(query);
    onChange(typed);
    setOpen(false);
  };

  return (
    <div className={`relative ${className}`}>
      <InputBase
        ref={inputRef}
        id={inputId}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={
          open && filtered[activeIndex]
            ? `${listboxId}-opt-${activeIndex}`
            : undefined
        }
        value={query}
        onChange={handleInput}
        onKeyDown={handleKeyDown}
        onFocus={() => setOpen(true)}
        onBlur={handleBlur}
        placeholder={placeholder}
        disabled={disabled}
        autoFocus={autoFocus}
        autoComplete="off"
      />

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          className="absolute z-20 mt-1 w-full max-h-64 overflow-y-auto rounded-md border border-border bg-popover text-popover-foreground shadow-lg transition-colors duration-300"
        >
          {filtered.length === 0 ? (
            <li
              role="option"
              aria-selected="false"
              className="px-3 py-2 text-sm text-muted-foreground cursor-default"
            >
              {emptyText.replace('{query}', query.trim())}
            </li>
          ) : (
            filtered.slice(0, 100).map((option, i) => {
              const isActive = i === activeIndex;
              const selected = option === value && !hasActiveMatch;
              return (
                <li
                  key={option}
                  id={`${listboxId}-opt-${i}`}
                  role="option"
                  aria-selected={selected}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    commit(option);
                  }}
                  onMouseEnter={() => setActiveIndex(i)}
                  className={`px-3 py-2 text-sm cursor-pointer transition-colors duration-300 ${
                    isActive ? 'bg-accent text-accent-foreground' : ''
                  }`}
                >
                  {option}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
};

export default SearchableSelect;
