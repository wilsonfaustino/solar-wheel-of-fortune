import type { Cycle, CycleStatus, SpecialEvent } from '../types/name';
import { addDays, daysBetween, MS_PER_DAY, toISODay } from './date';

/** Cooldown is the last cooldownWeeks of the cycle, ending on the cycle end date. */
export function getCooldownRange(cycle: Cycle): { start: string; end: string } {
  return {
    start: addDays(cycle.end, -(cycle.cooldownWeeks * 7) + 1),
    end: cycle.end,
  };
}

export function isWeekday(isoDay: string): boolean {
  const weekday = new Date(Date.parse(isoDay)).getUTCDay();
  return weekday >= 1 && weekday <= 5;
}

function weekdaysByCalendarWeek(cycle: Cycle): string[][] {
  const weeks: string[][] = [];
  const end = Date.parse(cycle.end);
  for (let ms = Date.parse(cycle.start); ms <= end; ms += MS_PER_DAY) {
    const day = new Date(ms);
    const weekday = day.getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    if (weekday === 1 || weeks.length === 0) weeks.push([]);
    weeks.at(-1)?.push(toISODay(day));
  }
  return weeks;
}

/**
 * Weekdays per calendar week covered by the cycle, in order. Blocks follow Mon-Fri rather than
 * running five weekdays from the start date, so no block steps over a weekend.
 * A cycle opening or closing mid-week gives a short first or last entry.
 */
export function getWeekdaysPerWeek(cycle: Cycle, weeks = weekdaysByCalendarWeek(cycle)): number[] {
  return weeks.map((week) => week.length);
}

export type CycleDayProgress = 'done' | 'today' | 'upcoming';

export interface CycleGridDay {
  isoDay: string;
  progress: CycleDayProgress;
  isCooldown: boolean;
  /** Holiday wins when a holiday and a plain event both cover the day. */
  eventKind: 'holiday' | 'event' | null;
  eventNames: string[];
}

function toProgress(isoDay: string, todayISO: string): CycleDayProgress {
  if (isoDay < todayISO) return 'done';
  return isoDay === todayISO ? 'today' : 'upcoming';
}

/** Rows are calendar weeks; each row has 5 slots Mon-Fri, null for weekdays outside the cycle (short first/last week). */
export function getCycleDayGrid(
  cycle: Cycle,
  todayISO: string,
  events: SpecialEvent[],
  weeks = weekdaysByCalendarWeek(cycle)
): (CycleGridDay | null)[][] {
  // A zero-week cooldown starts the day after the cycle ends, so no cycle day is flagged.
  const cooldownStart = getCooldownRange(cycle).start;

  return weeks.map((week) => {
    const slots: (CycleGridDay | null)[] = [null, null, null, null, null];
    for (const isoDay of week) {
      const overlapping = events.filter((event) => event.start <= isoDay && isoDay <= event.end);
      let eventKind: CycleGridDay['eventKind'] = null;
      if (overlapping.some((event) => event.isHoliday)) eventKind = 'holiday';
      else if (overlapping.length > 0) eventKind = 'event';

      slots[new Date(isoDay).getUTCDay() - 1] = {
        isoDay,
        progress: toProgress(isoDay, todayISO),
        isCooldown: isoDay >= cooldownStart,
        eventKind,
        eventNames: overlapping.map((event) => event.name),
      };
    }
    return slots;
  });
}

/** 1-based calendar week holding the nth elapsed weekday. */
function weekIndexOf(weekdaysPerWeek: number[], weekdayOfCycle: number): number {
  let elapsed = 0;
  for (const [index, weekdays] of weekdaysPerWeek.entries()) {
    elapsed += weekdays;
    if (weekdayOfCycle <= elapsed) return index + 1;
  }
  return weekdaysPerWeek.length;
}

/** Inclusive Mon-Fri count. Weekends carry no cycle capacity, so they take no room on the axis. */
export function weekdaysBetween(fromISO: string, toISO: string): number {
  const end = Date.parse(toISO);
  let count = 0;
  for (let ms = Date.parse(fromISO); ms <= end; ms += MS_PER_DAY) {
    const weekday = new Date(ms).getUTCDay();
    if (weekday >= 1 && weekday <= 5) count += 1;
  }
  return count;
}

function buildStatus(
  cycle: Cycle,
  todayISO: string,
  upcoming: Cycle | undefined
): CycleStatus | null {
  const weeks = weekdaysByCalendarWeek(cycle);
  const weekdaysPerWeek = getWeekdaysPerWeek(cycle, weeks);
  const totalCycleWeekdays = weekdaysPerWeek.reduce((sum, days) => sum + days, 0);
  // A cycle made only of weekend days holds no working time, so it has no position to report.
  if (totalCycleWeekdays === 0) return null;

  const cooldown = getCooldownRange(cycle);
  const inCooldown = cycle.cooldownWeeks > 0 && todayISO >= cooldown.start;
  const phaseStart = inCooldown ? cooldown.start : cycle.start;
  const phaseEnd = inCooldown ? cycle.end : addDays(cooldown.start, -1);
  const weekdayOfCycle = weekdaysBetween(cycle.start, todayISO);
  // A zero-week cooldown yields an empty range, so this lands on 0 without a branch.
  const cooldownWeekdays = weekdaysBetween(cooldown.start, cooldown.end);

  return {
    cycle,
    phase: inCooldown ? 'cooldown' : 'cycle',
    dayOfPhase: daysBetween(phaseStart, todayISO) + 1,
    totalPhaseDays: daysBetween(phaseStart, phaseEnd) + 1,
    percentComplete: Math.round((weekdayOfCycle / totalCycleWeekdays) * 100),
    weekOfCycle: weekIndexOf(weekdaysPerWeek, weekdayOfCycle),
    totalCycleWeeks: weekdaysPerWeek.length,
    weeks,
    weekdaysPerWeek,
    weekdayOfCycle,
    totalCycleWeekdays,
    cooldownWeekdays,
    daysToCooldownStart: inCooldown ? 0 : daysBetween(todayISO, cooldown.start),
    daysToCycleEnd: daysBetween(todayISO, cycle.end),
    nextCycle: upcoming
      ? { cycle: upcoming, daysUntilStart: daysBetween(todayISO, upcoming.start) }
      : null,
  };
}

export function getCycleStatus(cycles: Cycle[], todayISO: string): CycleStatus | null {
  const sorted = [...cycles].sort((a, b) => a.start.localeCompare(b.start));
  const current = sorted.find((cycle) => todayISO >= cycle.start && todayISO <= cycle.end);
  if (!current) return null;

  return buildStatus(
    current,
    todayISO,
    sorted.find((candidate) => candidate.start > todayISO)
  );
}
