import type { BreakRule, TimeEntry } from '@time-tracker/shared';

import { minutesBetween, takenBreakMinutes } from '@/lib/time';

export interface LiveStats {
  /** Worked time excluding breaks, in ms. */
  workedMs: number;
  /** Taken break time (incl. a running break), in ms. */
  breakMs: number;
  /** Running break duration in ms, or null when not on a break. */
  runningBreakMs: number | null;
  runningBreakId: string | null;
}

/** Live numbers derived only from server timestamps (clockIn, break startAt/endAt). */
export function computeLiveStats(entry: TimeEntry, now: Date): LiveStats {
  const end = entry.clockOut ? new Date(entry.clockOut) : now;
  const totalMs = Math.max(0, end.getTime() - Date.parse(entry.clockIn));
  const breakMs = takenBreakMinutes(entry.breaks, end) * 60_000;
  const running = entry.breaks.find((b) => b.endAt === null) ?? null;
  return {
    workedMs: Math.max(0, totalMs - breakMs),
    breakMs,
    runningBreakMs: running ? minutesBetween(running.startAt, now) * 60_000 : null,
    runningBreakId: running?.id ?? null,
  };
}

export interface BreakRuleStatus {
  /** The highest rule whose threshold is reached (G-04), or null. */
  rule: BreakRule | null;
  /** Required minutes still missing for that rule (0 when met). */
  missingMinutes: number;
}

/**
 * Mirrors the server rule at clock-out (G-04): the highest rule with `minWorkMinutes` ≤ worked minutes
 * applies, and any missing `requiredBreakMinutes` would be deducted.
 */
export function evaluateBreakRules(
  rules: readonly BreakRule[],
  workedMinutes: number,
  breakMinutes: number,
): BreakRuleStatus {
  const rule = rules
    .filter((r) => r.minWorkMinutes <= workedMinutes)
    .reduce<BreakRule | null>((best, r) => (!best || r.minWorkMinutes > best.minWorkMinutes ? r : best), null);
  if (!rule) return { rule: null, missingMinutes: 0 };
  return { rule, missingMinutes: Math.max(0, Math.ceil(rule.requiredBreakMinutes - breakMinutes)) };
}

/** G-03: without a linked shift, overtime starts after 8 h. */
export const DEFAULT_DAY_MINUTES = 480;

export interface TodayTotals {
  workedMinutes: number;
  breakMinutes: number;
  overtimeMinutes: number;
}

/**
 * Today's totals for the KPI cards: closed entries use the server numbers, the open entry
 * uses live stats (overtime = worked beyond its shift, or beyond 8 h without one).
 */
export function computeTodayTotals(entries: readonly TimeEntry[], openEntry: TimeEntry | null, now: Date): TodayTotals {
  const totals: TodayTotals = { workedMinutes: 0, breakMinutes: 0, overtimeMinutes: 0 };
  for (const e of entries) {
    if (e.clockOut === null) continue;
    totals.workedMinutes += e.workedMinutes;
    totals.breakMinutes += e.breakMinutes;
    totals.overtimeMinutes += e.overtimeMinutes;
  }
  if (openEntry) {
    const live = computeLiveStats(openEntry, now);
    const worked = live.workedMs / 60_000;
    const planned = openEntry.shift ? minutesBetween(openEntry.shift.plannedStart, openEntry.shift.plannedEnd) : DEFAULT_DAY_MINUTES;
    totals.workedMinutes += worked;
    totals.breakMinutes += live.breakMs / 60_000;
    totals.overtimeMinutes += Math.max(0, worked - planned);
  }
  return totals;
}
