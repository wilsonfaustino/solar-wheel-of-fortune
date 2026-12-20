import { CalendarClock } from 'lucide-react';
import { memo, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { useLocalDay } from '../../hooks/useLocalDay';
import { selectActiveList, useNameStore } from '../../stores/useNameStore';
import { getEventCountdown } from '../../utils/event';

function formatDays(days: number): string {
  return `${days} ${days === 1 ? 'DAY' : 'DAYS'}`;
}

function EventCountdownBadgeComponent() {
  const events = useNameStore((state) => selectActiveList(state)?.events);
  const today = useLocalDay();
  const countdown = useMemo(() => getEventCountdown(events ?? [], today), [events, today]);

  if (!countdown) return null;

  const { event, isActive, daysUntilStart, daysRemaining } = countdown;

  return (
    <div
      data-testid="event-countdown-badge"
      className={cn(
        'flex max-w-full items-center gap-3 border px-4 py-2 font-mono',
        isActive ? 'border-accent bg-accent-10' : 'border-border-light bg-black/90'
      )}
    >
      <CalendarClock className={cn('size-5', isActive ? 'text-accent' : 'text-text/50')} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 [overflow-wrap:anywhere]">
        <span className="text-[10px] tracking-[0.2em] text-text/65">
          {isActive ? 'HAPPENING NOW' : 'NEXT EVENT'}
        </span>
        <span className="text-sm tracking-[0.18em] text-text">{event.name.toUpperCase()}</span>
        <span className={cn('text-lg font-medium', isActive ? 'text-accent' : 'text-text/70')}>
          {isActive ? `${formatDays(daysRemaining)} LEFT` : `IN ${formatDays(daysUntilStart)}`}
        </span>
      </div>
    </div>
  );
}

export const EventCountdownBadge = memo(EventCountdownBadgeComponent);
