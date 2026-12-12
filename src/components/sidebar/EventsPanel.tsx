import { selectActiveList, useNameStore } from '../../stores/useNameStore';
import type { SpecialEvent } from '../../types/name';
import { addDays, daysBetween } from '../../utils/cycle';
import { Switch } from '../ui/switch';
import { LABEL_CLASS, NUMBER_CLASS, ScheduleEditor } from './ScheduleEditor';

const MAX_EVENT_DURATION_DAYS = 365;
const initial = { duration: '1', isHoliday: false };

function eventDates(name: string, start: string, { duration, isHoliday }: typeof initial) {
  if (!start) return 'Start date is required';
  const days = Number(duration);
  if (!Number.isInteger(days) || days < 1) {
    return 'Duration must be a whole number of days, at least 1';
  }
  if (days > MAX_EVENT_DURATION_DAYS) {
    return `Duration must be ${MAX_EVENT_DURATION_DAYS} days or fewer`;
  }
  return { name, start, end: addDays(start, days - 1), isHoliday };
}

function editEvent(event: SpecialEvent) {
  const days = daysBetween(event.start, event.end) + 1;
  return {
    duration: String(Number.isInteger(days) ? Math.max(1, days) : 1),
    isHoliday: Boolean(event.isHoliday),
  };
}

export function EventsPanel() {
  const events = useNameStore((state) => selectActiveList(state)?.events);
  const { addEvent, updateEvent, deleteEvent } = useNameStore.getState();
  return (
    <div className="flex flex-col border-t border-t-border-light">
      <h3 className="px-4 pt-4 font-mono text-xs tracking-[0.2em] text-white/50">SPECIAL EVENTS</h3>
      <ScheduleEditor
        label="Event"
        items={events ?? []}
        initial={initial}
        edit={editEvent}
        save={eventDates}
        add={addEvent}
        update={updateEvent}
        remove={deleteEvent}
      >
        {(fields, change) => (
          <>
            <label className={LABEL_CLASS}>
              <span>DURATION</span>
              <span className="flex shrink-0 items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={MAX_EVENT_DURATION_DAYS}
                  value={fields.duration}
                  onChange={(e) => change({ ...fields, duration: e.target.value })}
                  onWheel={(e) => e.currentTarget.blur()}
                  className={NUMBER_CLASS}
                  aria-label="Event duration in days"
                />
                <span className="w-10">{Number(fields.duration) === 1 ? 'DAY' : 'DAYS'}</span>
              </span>
            </label>
            <label htmlFor="event-holiday" className={`${LABEL_CLASS} cursor-pointer`}>
              <span>HOLIDAY</span>
              <Switch
                id="event-holiday"
                checked={fields.isHoliday}
                onCheckedChange={(isHoliday) => change({ ...fields, isHoliday })}
                aria-label="Holiday"
              />
            </label>
          </>
        )}
      </ScheduleEditor>
    </div>
  );
}
