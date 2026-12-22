import type { Break } from '@time-tracker/shared';

import type { Translate } from '@/i18n';

/** Facility timezone (G-09) — business days, weeks and displayed times use it. */
export const FACILITY_TIME_ZONE = 'Africa/Cairo';

const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;

function datePartsInZone(date: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: FACILITY_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((p) => p.type === type)?.value ?? '0');
  return { year: pick('year'), month: pick('month'), day: pick('day') };
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** Calendar date (YYYY-MM-DD) of an instant in the facility timezone. */
export function toFacilityDate(date: Date): string {
  const { year, month, day } = datePartsInZone(date);
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function facilityToday(): string {
  return toFacilityDate(new Date());
}

/** Adds days to a YYYY-MM-DD date (pure calendar math in UTC). */
export function addDays(isoDate: string, days: number): string {
  const base = Date.parse(`${isoDate}T00:00:00Z`);
  return new Date(base + days * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Monday of the ISO week containing the date (D-09: weeks start Monday). */
export function weekStart(isoDate: string): string {
  const day = new Date(`${isoDate}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  const offset = (day + 6) % 7;
  return addDays(isoDate, -offset);
}

/** A YYYY-MM-DD date as a Date at noon UTC, safe to format in the facility timezone. */
export function calendarDate(isoDate: string): Date {
  return new Date(`${isoDate}T12:00:00Z`);
}

export function minutesBetween(startIso: string, end: Date | string): number {
  const endMs = typeof end === 'string' ? Date.parse(end) : end.getTime();
  return Math.max(0, (endMs - Date.parse(startIso)) / MS_PER_MINUTE);
}

/** Minutes of taken breaks up to `now` (a running break counts until now). */
export function takenBreakMinutes(breaks: readonly Break[], now: Date): number {
  return breaks.reduce((sum, b) => sum + minutesBetween(b.startAt, b.endAt ?? now), 0);
}

/** Elapsed milliseconds → "HH:MM:SS" with locale digits. */
export function formatTimer(totalMs: number, locale: string): string {
  const totalSeconds = Math.max(0, Math.floor(totalMs / 1000));
  const nf = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false });
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${nf.format(h)}:${nf.format(m)}:${nf.format(s)}`;
}

/** Minutes → "7h 30m" / "45 min" in the current language. */
export function formatDuration(minutes: number, locale: string, t: Translate): string {
  const total = Math.max(0, Math.round(minutes));
  const nf = new Intl.NumberFormat(locale);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return t('common.durationMinutes', { m: nf.format(m) });
  return t('common.duration', { h: nf.format(h), m: nf.format(m) });
}

export function formatHours(hours: number, locale: string, t: Translate): string {
  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  return t('common.hoursShort', { h: nf.format(hours) });
}

export function formatTime(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: FACILITY_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

export function formatDayLong(isoDate: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: FACILITY_TIME_ZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(calendarDate(isoDate));
}

export function formatDayShort(isoDate: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: FACILITY_TIME_ZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(calendarDate(isoDate));
}

/** "Today" / "Tomorrow" / "Yesterday" or the long day name. */
export function formatRelativeDay(isoDate: string, locale: string, t: Translate): string {
  const today = facilityToday();
  if (isoDate === today) return `${t('common.today')} · ${formatDayLong(isoDate, locale)}`;
  if (isoDate === addDays(today, 1)) return `${t('common.tomorrow')} · ${formatDayLong(isoDate, locale)}`;
  if (isoDate === addDays(today, -1)) return `${t('common.yesterday')} · ${formatDayLong(isoDate, locale)}`;
  return formatDayLong(isoDate, locale);
}
