import { APP_TIMEZONE } from '../config/env.js';

const DAY_MS = 24 * 60 * 60 * 1000;

function parseDate(date: string): [number, number, number] {
  const [y, m, d] = date.split('-').map(Number);
  if (y === undefined || m === undefined || d === undefined) throw new Error(`Invalid date ${date}`);
  return [y, m, d];
}

/** Offset (ms) of the timezone from UTC at the given instant. */
function tzOffsetMs(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(instant);
  const get = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((p) => p.type === type)?.value ?? '0');
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/** Calendar date (YYYY-MM-DD) of an instant in the facility timezone. */
export function dateInTz(instant: Date = new Date(), timeZone: string = APP_TIMEZONE): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    instant,
  );
}

/** Adds days to a YYYY-MM-DD date. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = parseDate(date);
  return new Date(Date.UTC(y, m - 1, d) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Monday of the week containing the date (weeks start Monday, D-09). */
export function mondayOf(date: string): string {
  const [y, m, d] = parseDate(date);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Sunday
  return addDays(date, -((dow + 6) % 7));
}

/** UTC instant of a wall-clock time on a date in the facility timezone. */
export function zonedTimeToUtc(date: string, hour = 0, minute = 0, timeZone: string = APP_TIMEZONE): Date {
  const [y, m, d] = parseDate(date);
  const wall = Date.UTC(y, m - 1, d, hour, minute);
  let utc = wall;
  for (let i = 0; i < 3; i += 1) {
    utc = wall - tzOffsetMs(new Date(utc), timeZone);
  }
  return new Date(utc);
}

/** Normalizes a Postgres timestamp ("2026-12-21 08:00:00+00") to ISO-8601 UTC. */
export function toIso(value: string): string {
  return new Date(value).toISOString();
}

export function toIsoOrNull(value: string | null): string | null {
  return value === null ? null : toIso(value);
}
