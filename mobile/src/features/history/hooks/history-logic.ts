import type { TimeEntry } from '@time-tracker/shared';

import { weekStart } from '@/lib/time';

export type HistoryGrouping = 'day' | 'week';

export interface HistorySection {
  key: string;
  grouping: HistoryGrouping;
  /** workDate (day) or Monday of the week (week), YYYY-MM-DD. */
  date: string;
  workedMinutes: number;
  overtimeMinutes: number;
  data: TimeEntry[];
}

/** Groups entries (newest first) into day or ISO-week sections with totals. */
export function groupEntries(entries: readonly TimeEntry[], grouping: HistoryGrouping): HistorySection[] {
  const sections = new Map<string, HistorySection>();
  for (const entry of entries) {
    const date = grouping === 'day' ? entry.workDate : weekStart(entry.workDate);
    let section = sections.get(date);
    if (!section) {
      section = { key: `${grouping}-${date}`, grouping, date, workedMinutes: 0, overtimeMinutes: 0, data: [] };
      sections.set(date, section);
    }
    section.workedMinutes += entry.workedMinutes;
    section.overtimeMinutes += entry.overtimeMinutes;
    section.data.push(entry);
  }
  return [...sections.values()].sort((a, b) => (a.date < b.date ? 1 : -1));
}
