/** The app reads days in local time; toISOString() is UTC and shifts the day late in the evening. */
export function toLocalIsoDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function isoDayOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toLocalIsoDay(date);
}
