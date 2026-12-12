import { selectActiveList, useNameStore } from '../../stores/useNameStore';
import type { Cycle } from '../../types/name';
import { formatShortDay, getCooldownRange, weekdaysBetween } from '../../utils/cycle';
import { countRangeDays } from '../../utils/name';
import { DatePicker } from '../ui/date-picker';
import { LABEL_CLASS, NUMBER_CLASS, ScheduleEditor } from './ScheduleEditor';

const initial = { end: '', weeks: '1' };

function cycleDates(name: string, start: string, { end, weeks }: typeof initial) {
  if (!start || !end) return 'Start and end dates are required';
  if (end < start) return 'End date must be after start date';
  if (weekdaysBetween(start, end) === 0) return 'Cycle must include at least one weekday';
  const cooldownWeeks = Number(weeks) || 0;
  if (cooldownWeeks * 7 >= countRangeDays(start, end)) return 'Cooldown must fit inside the cycle';
  return { name, start, end, cooldownWeeks };
}

function cooldownDetails(cycle: Cycle) {
  const cooldown = getCooldownRange(cycle);
  return (
    <div className="text-white/40">
      {cycle.cooldownWeeks > 0
        ? `${cycle.cooldownWeeks}W · ${formatShortDay(cooldown.start)} → ${formatShortDay(cooldown.end)}`
        : 'NO COOLDOWN'}
    </div>
  );
}

export function CyclesPanel() {
  const cycles = useNameStore((state) => selectActiveList(state)?.cycles);
  const { addCycle, updateCycle, deleteCycle } = useNameStore.getState();
  return (
    <div className="flex flex-col flex-1 min-h-0">
      <ScheduleEditor
        label="Cycle"
        items={cycles ?? []}
        initial={initial}
        edit={(cycle) => ({ end: cycle.end, weeks: String(cycle.cooldownWeeks) })}
        save={cycleDates}
        add={addCycle}
        update={updateCycle}
        remove={deleteCycle}
        details={cooldownDetails}
      >
        {(fields, change) => (
          <>
            <label className={LABEL_CLASS}>
              <span>TO</span>
              <DatePicker
                value={fields.end}
                onChange={(end) => change({ ...fields, end })}
                aria-label="Cycle end date"
              />
            </label>
            <label className={LABEL_CLASS}>
              <span>COOLDOWN WEEKS</span>
              <input
                type="number"
                min={0}
                max={12}
                value={fields.weeks}
                onChange={(e) => change({ ...fields, weeks: e.target.value })}
                className={NUMBER_CLASS}
              />
            </label>
          </>
        )}
      </ScheduleEditor>
    </div>
  );
}
