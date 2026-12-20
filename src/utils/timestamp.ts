import type { ISOTimestamp } from '../types/name';

export function nowTimestamp(): ISOTimestamp {
  return new Date().toISOString();
}

// A date-time without Z or an offset is local time, so it names a different instant on each device
const LOCAL_DATE_TIME = /T(?!.*(Z|[+-]\d{2}:?\d{2})$)/i;

/** Returns the canonical ISO text, or null when the value is not an unambiguous date string. */
export function readTimestamp(value: unknown): ISOTimestamp | null {
  if (typeof value !== 'string' || LOCAL_DATE_TIME.test(value)) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

export function parseTimestamp(value: unknown): ISOTimestamp {
  const timestamp = readTimestamp(value);
  if (timestamp === null) throw new Error(`Invalid timestamp: ${String(value)}`);
  return timestamp;
}

export function byTimestamp(a: { timestamp: ISOTimestamp }, b: { timestamp: ISOTimestamp }) {
  return a.timestamp.localeCompare(b.timestamp);
}
