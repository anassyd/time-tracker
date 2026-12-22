/**
 * Facility-timezone helpers (G-09). All business dates are computed in Africa/Cairo,
 * weeks start on Monday (D-09). Plain dates are `YYYY-MM-DD` strings.
 */
export const APP_TIMEZONE = 'Africa/Cairo';

const partsFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: APP_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function zonedParts(date: Date): ZonedParts {
  const map: Record<string, number> = {};
  for (const part of partsFormatter.formatToParts(date)) {
    if (part.type !== 'literal') map[part.type] = Number(part.value);
  }
  return {
    year: map.year ?? 1970,
    month: map.month ?? 1,
    day: map.day ?? 1,
    hour: (map.hour ?? 0) % 24,
    minute: map.minute ?? 0,
    second: map.second ?? 0,
  };
}

const pad = (n: number): string => String(n).padStart(2, '0');

/** Offset of the facility timezone from UTC at the given instant, in ms. */
function offsetMs(date: Date): number {
  const p = zonedParts(date);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** `YYYY-MM-DD` of an instant in the facility timezone. */
export function zonedDate(input: string | Date): string {
  const p = zonedParts(typeof input === 'string' ? new Date(input) : input);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** `HH:mm` of an instant in the facility timezone. */
export function zonedTime(input: string | Date): string {
  const p = zonedParts(typeof input === 'string' ? new Date(input) : input);
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

/** Value for `<input type="datetime-local">`, in the facility timezone. */
export function toDateTimeLocal(iso: string): string {
  return `${zonedDate(iso)}T${zonedTime(iso)}`;
}

/** Converts a facility-local wall time (`YYYY-MM-DD` + `HH:mm`) to an ISO UTC instant. */
export function zonedToIso(date: string, time: string): string {
  const [y = 1970, mo = 1, d = 1] = date.split('-').map(Number);
  const [h = 0, mi = 0] = time.split(':').map(Number);
  const wall = Date.UTC(y, mo - 1, d, h, mi);
  let utc = wall - offsetMs(new Date(wall));
  // Re-check once: the offset may differ at the real instant (DST transitions).
  const second = wall - offsetMs(new Date(utc));
  if (second !== utc) utc = second;
  return new Date(utc).toISOString();
}

/** Converts a `datetime-local` value (facility time) to ISO UTC, or null when empty/invalid. */
export function dateTimeLocalToIso(value: string): string | null {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(value);
  if (!match?.[1] || !match[2]) return null;
  return zonedToIso(match[1], match[2]);
}

export function todayDate(): string {
  return zonedDate(new Date());
}

function dateToUtc(date: string): Date {
  const [y = 1970, m = 1, d = 1] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function utcToDate(value: Date): string {
  return `${value.getUTCFullYear()}-${pad(value.getUTCMonth() + 1)}-${pad(value.getUTCDate())}`;
}

export function addDays(date: string, days: number): string {
  const value = dateToUtc(date);
  value.setUTCDate(value.getUTCDate() + days);
  return utcToDate(value);
}

/** Monday of the week containing `date`. */
export function startOfWeek(date: string): string {
  const weekday = dateToUtc(date).getUTCDay(); // 0 = Sunday
  return addDays(date, -((weekday + 6) % 7));
}

export function startOfMonth(date: string): string {
  return `${date.slice(0, 7)}-01`;
}

export function endOfMonth(date: string): string {
  const value = dateToUtc(startOfMonth(date));
  value.setUTCMonth(value.getUTCMonth() + 1);
  value.setUTCDate(0);
  return utcToDate(value);
}

/** Date list from `from` to `to` inclusive. */
export function dateRange(from: string, to: string): string[] {
  const days: string[] = [];
  for (let d = from; d <= to && days.length < 400; d = addDays(d, 1)) days.push(d);
  return days;
}

/** A plain date as a Date at UTC midnight, for Intl formatting with timeZone 'UTC'. */
export function plainDateToUtc(date: string): Date {
  return dateToUtc(date);
}

/** Whole minutes between two instants. */
export function minutesBetween(fromIso: string, to: Date): number {
  return Math.max(0, Math.floor((to.getTime() - new Date(fromIso).getTime()) / 60000));
}
