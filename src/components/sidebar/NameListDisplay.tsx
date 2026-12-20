import { Search, X } from 'lucide-react';
import { memo, useState } from 'react';
import { useLocalDay } from '../../hooks/useLocalDay';
import type { Name } from '../../types/name';
import { isUnavailableToday } from '../../utils/name';
import { Button } from '../ui/button';
import { TooltipProvider } from '../ui/tooltip';
import { type NameActions, NameListItem } from './NameListItem';

interface NameListDisplayProps extends NameActions {
  names: Name[];
}

function NameListDisplayComponent({ names, ...actions }: Readonly<NameListDisplayProps>) {
  const today = useLocalDay();
  const renderName = (name: Name) => (
    <NameListItem key={name.id} name={name} today={today} {...actions} />
  );
  const [searchQuery, setSearchQuery] = useState('');
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;
  const matchingNames = isSearching
    ? names.filter((n) => n.value.toLowerCase().includes(normalizedQuery))
    : names;
  const activeNames = names.filter((n) => !n.isExcluded);
  const excludedNames = names.filter((n) => n.isExcluded);
  const visibleActiveNames = matchingNames.filter((n) => !n.isExcluded);
  const visibleExcludedNames = matchingNames.filter((n) => n.isExcluded);
  const unavailableCount = activeNames.filter((n) => isUnavailableToday(n, today)).length;
  const countSegments = [
    `${activeNames.length - unavailableCount} ACTIVE`,
    unavailableCount > 0 && `${unavailableCount} UNAVAILABLE`,
    excludedNames.length > 0 && `${excludedNames.length} EXCLUDED`,
  ].filter((segment): segment is string => Boolean(segment));

  if (names.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center py-12">
        <div className="text-center">
          <div className="font-mono text-sm mb-2 text-text/80">No names yet</div>
          <div className="font-mono text-xs text-text/65">Add names above to get started</div>
        </div>
      </div>
    );
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex-1 min-h-36 overflow-y-auto scrollbar-themed">
        <div className="px-4 py-2 sticky top-0 z-10 bg-neutral-950 border-b border-b-white/10">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 size-4 text-text/65" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && searchQuery) {
                  event.stopPropagation();
                  setSearchQuery('');
                }
              }}
              placeholder="Search names"
              aria-label="Search names"
              className="h-11 w-full bg-black/50 border border-white/20 pl-9 pr-12 font-mono text-sm text-text placeholder:text-text/60 focus:border-accent focus:outline-none"
            />
            {searchQuery && (
              <Button
                type="button"
                variant="tech-ghost"
                size="icon-sm"
                className="absolute right-0 size-11"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
              >
                <X className="size-4" />
              </Button>
            )}
          </div>
          <output
            data-testid="name-search-count"
            aria-live="polite"
            className="block pt-1 font-mono text-xs tracking-wider text-text/65 empty:hidden"
          >
            {isSearching && `${matchingNames.length} of ${names.length} names`}
          </output>
        </div>

        {/* Name Count Header */}
        <div className="px-4 py-2 bg-neutral-950 border-b border-b-white/10">
          <div
            data-testid="name-count-header"
            className="flex flex-wrap gap-x-[1ch] text-xs font-mono tracking-wider text-text/65"
          >
            {countSegments.map((segment, index) => (
              <span key={segment} className="whitespace-nowrap">
                {index > 0 && '· '}
                {segment}
              </span>
            ))}
          </div>
        </div>

        {isSearching && matchingNames.length === 0 && (
          <div
            data-testid="name-search-empty"
            className="px-4 py-8 text-center font-mono text-sm text-text/60"
          >
            <p className="mb-3 break-words [overflow-wrap:anywhere]">
              No names match "{searchQuery.trim()}"
            </p>
            <Button type="button" variant="tech-outline" onClick={() => setSearchQuery('')}>
              Clear search
            </Button>
          </div>
        )}

        {visibleActiveNames.map(renderName)}

        {visibleExcludedNames.length > 0 && (
          <>
            <div className="px-4 py-2 bg-white/5 border-t border-t-white/10">
              <div className="text-xs font-mono tracking-wider text-text/40">EXCLUDED</div>
            </div>
            {visibleExcludedNames.map(renderName)}
          </>
        )}
      </div>
    </TooltipProvider>
  );
}

export const NameListDisplay = memo(NameListDisplayComponent);
