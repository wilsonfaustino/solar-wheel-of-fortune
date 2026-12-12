import { MAX_NAME_LENGTH, MAX_UNAVAILABILITY_DAYS } from '../constants/defaults';
import type { Name } from '../types/name';
import { countRangeDays, fromLocalISODay, toLocalISODay } from './date';

export function isValidNameLength(value: string): boolean {
  return value.length > 0 && value.length <= MAX_NAME_LENGTH;
}

export function filterValidNames(names: string[]): string[] {
  return names.map((name) => name.trim()).filter(isValidNameLength);
}

// ISO day strings sort the same as the dates they hold
export function isUnavailableToday(name: Name, today: Date | string = new Date()): boolean {
  const { unavailableFrom, unavailableUntil } = name;
  if (!unavailableFrom || !unavailableUntil) return false;
  const todayISO = typeof today === 'string' ? today : toLocalISODay(today);
  return unavailableFrom <= todayISO && todayISO <= unavailableUntil;
}

export function validateUnavailabilityRange(
  from: string,
  until: string,
  todayISO: string
): string | null {
  if (!from || !until) return 'SELECT BOTH DATES';
  if (until < from) return 'END DATE IS BEFORE START DATE';
  if (until < todayISO) return 'END DATE IS IN THE PAST';
  if (countRangeDays(from, until) > MAX_UNAVAILABILITY_DAYS) {
    return `RANGE IS LONGER THAN ${MAX_UNAVAILABILITY_DAYS} DAYS`;
  }
  return null;
}

/** Short month and day after the range ends, in the browser locale unless one is given. */
export function formatReturnDay(unavailableUntil: string, locale?: string): string {
  const returnDay = fromLocalISODay(unavailableUntil);
  returnDay.setDate(returnDay.getDate() + 1);
  return returnDay.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
}
