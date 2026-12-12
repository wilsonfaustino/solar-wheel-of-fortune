export const MS_PER_DAY = 86_400_000;

const MONTH_LABELS = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

export function toISODay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function daysBetween(fromISO: string, toISO: string): number {
  return Math.round((Date.parse(toISO) - Date.parse(fromISO)) / MS_PER_DAY);
}

export function addDays(isoDay: string, days: number): string {
  return toISODay(new Date(Date.parse(isoDay) + days * MS_PER_DAY));
}

/** Compact label for narrow surfaces: 2026-08-11 -> AUG 11. */
export function formatShortDay(isoDay: string): string {
  const [, month, day] = isoDay.split('-');
  return `${MONTH_LABELS[Number(month) - 1]} ${Number(day)}`;
}

/** Local calendar day, unlike toISODay which uses UTC. */
export function toLocalISODay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function fromLocalISODay(isoDay: string): Date {
  const [year, month, day] = isoDay.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function countRangeDays(from: string, until: string) {
  return daysBetween(from, until) + 1;
}

export function formatDays(days: number) {
  return days + (days === 1 ? ' DAY' : ' DAYS');
}
