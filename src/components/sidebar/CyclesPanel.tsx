import { memo, useState } from 'react';
import { cn } from '@/lib/utils';
import { selectActiveCycles, useNameStore } from '../../stores/useNameStore';
import type { Cycle } from '../../types/name';
import { getCooldownRange, weekdaysBetween } from '../../utils/cycle';
import { countRangeDays, formatShortDay } from '../../utils/date';
import { DatePicker } from '../ui/date-picker';
import { INPUT_CLASS, ScheduleEditor } from './ScheduleEditor';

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

function CyclesPanelComponent() {
  const cycles = useNameStore(selectActiveCycles);
  const addCycle = useNameStore((state) => state.addCycle);
  const updateCycle = useNameStore((state) => state.updateCycle);
  const deleteCycle = useNameStore((state) => state.deleteCycle);

  const [end, setEnd] = useState('');
  const [cooldownWeeks, setCooldownWeeks] = useState('1');

  function handleSave(name: string, start: string, editingId?: string) {
    if (!start || !end) {
      return 'Start and end dates are required';
    }
    if (end < start) {
      return 'End date must be after start date';
    }
    if (weekdaysBetween(start, end) === 0) {
      return 'Cycle must include at least one weekday';
    }
    const totalDays = countRangeDays(start, end);
    const weeks = Number(cooldownWeeks) || 0;
    if (weeks * 7 >= totalDays) {
      return 'Cooldown must fit inside the cycle';
    }
    const values = {
      name,
      start,
      end,
      cooldownWeeks: weeks,
    };
    if (editingId) {
      updateCycle(editingId, values);
    } else {
      addCycle(values);
    }

    return undefined;
  }
  return (
    <div className="flex flex-col flex-1 min-h-0">
      <ScheduleEditor
        kind="Cycle"
        items={cycles}
        onSave={handleSave}
        onDelete={deleteCycle}
        details={cooldownDetails}
        onEdit={(item) => {
          setEnd(item?.end ?? '');
          setCooldownWeeks(String(item?.cooldownWeeks ?? 1));
        }}
      >
        <label className="flex items-center justify-between gap-3 whitespace-nowrap font-mono text-xs tracking-wider text-white/60">
          <span>TO</span>
          <DatePicker value={end} onChange={setEnd} aria-label="Cycle end date" />
        </label>
        <label className="flex items-center justify-between gap-3 whitespace-nowrap font-mono text-xs tracking-wider text-white/60">
          <span>COOLDOWN WEEKS</span>
          <input
            type="number"
            min={0}
            max={12}
            value={cooldownWeeks}
            onChange={(e) => setCooldownWeeks(e.target.value)}
            className={cn(INPUT_CLASS, 'w-20 shrink-0')}
          />
        </label>
      </ScheduleEditor>
    </div>
  );
}

export const CyclesPanel = memo(CyclesPanelComponent);
