import { memo, useState } from 'react';
import { cn } from '@/lib/utils';
import { selectActiveEvents, useNameStore } from '../../stores/useNameStore';
import { addDays, countRangeDays } from '../../utils/date';
import { Switch } from '../ui/switch';
import { INPUT_CLASS, ScheduleEditor } from './ScheduleEditor';

const MAX_EVENT_DURATION_DAYS = 365;

function EventsPanelComponent() {
  const events = useNameStore(selectActiveEvents);
  const addEvent = useNameStore((state) => state.addEvent);
  const updateEvent = useNameStore((state) => state.updateEvent);
  const deleteEvent = useNameStore((state) => state.deleteEvent);

  const [durationDays, setDurationDays] = useState('1');
  const [isHoliday, setIsHoliday] = useState(false);

  function handleSave(name: string, start: string, editingId?: string) {
    if (!start) {
      return 'Start date is required';
    }
    const parsedDuration = Number(durationDays);
    if (!Number.isInteger(parsedDuration) || parsedDuration < 1) {
      return 'Duration must be a whole number of days, at least 1';
    }
    if (parsedDuration > MAX_EVENT_DURATION_DAYS) {
      return `Duration must be ${MAX_EVENT_DURATION_DAYS} days or fewer`;
    }
    const values = {
      name,
      start,
      end: addDays(start, parsedDuration - 1),
      isHoliday,
    };
    if (editingId) {
      updateEvent(editingId, values);
    } else {
      addEvent(values);
    }

    return undefined;
  }
  return (
    <div className="flex flex-col border-t border-t-border-light">
      <h3 className="px-4 pt-4 font-mono text-xs tracking-[0.2em] text-white/50">SPECIAL EVENTS</h3>
      <ScheduleEditor
        kind="Event"
        items={events}
        onSave={handleSave}
        onDelete={deleteEvent}
        onEdit={(item) => {
          const duration = item ? countRangeDays(item.start, item.end) : 1;
          setDurationDays(String(Number.isInteger(duration) ? Math.max(1, duration) : 1));
          setIsHoliday(Boolean(item?.isHoliday));
        }}
      >
        <label className="flex items-center justify-between gap-3 whitespace-nowrap font-mono text-xs tracking-wider text-white/60">
          <span>DURATION</span>
          <span className="flex shrink-0 items-center gap-2">
            <input
              type="number"
              min={1}
              max={MAX_EVENT_DURATION_DAYS}
              value={durationDays}
              onChange={(e) => setDurationDays(e.target.value)}
              onWheel={(e) => e.currentTarget.blur()}
              className={cn(INPUT_CLASS, 'w-20 shrink-0')}
              aria-label="Event duration in days"
            />
            <span className="w-10">{Number(durationDays) === 1 ? 'DAY' : 'DAYS'}</span>
          </span>
        </label>
        <label
          htmlFor="event-holiday"
          className="flex cursor-pointer items-center justify-between gap-3 whitespace-nowrap font-mono text-xs tracking-wider text-white/60"
        >
          <span>HOLIDAY</span>
          <Switch
            id="event-holiday"
            checked={isHoliday}
            onCheckedChange={setIsHoliday}
            aria-label="Holiday"
          />
        </label>
      </ScheduleEditor>
    </div>
  );
}

export const EventsPanel = memo(EventsPanelComponent);
