import type { ISOTimestamp } from '../types/name';

export function nowTimestamp(): ISOTimestamp {
  return new Date().toISOString();
}

/** Returns the canonical ISO text, or null when the value is not a date string. */
export function readTimestamp(value: unknown): ISOTimestamp | null {
  if (typeof value !== 'string') return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

export function parseTimestamp(value: unknown): ISOTimestamp {
  const timestamp = readTimestamp(value);
  if (timestamp === null) throw new Error(`Invalid timestamp: ${String(value)}`);
  return timestamp;
}
