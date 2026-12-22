import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { ReportQuery, ReportRow, ReportSummary } from '@time-tracker/shared';
import { AppError, fromPostgrest } from '../../lib/errors.js';

const EXPORT_BUCKET = 'exports';
const num = z.coerce.number();
const reportRowsSchema = z.array(
  z.object({
    period_start: z.string(),
    user_id: z.string(),
    employee_name: z.string(),
    weekly_target_hours: num,
    entries: num,
    worked_minutes: num,
    overtime_minutes: num,
    late_arrivals: num,
  }),
);

/** Aggregates via public.report_summary (security invoker → RLS; the route is admin-only). */
export async function getSummary(db: SupabaseClient, query: ReportQuery): Promise<ReportSummary> {
  const { data, error } = await db.rpc('report_summary', {
    p_from: query.from,
    p_to: query.to,
    p_group: query.groupBy,
    p_user_id: query.userId ?? null,
  });
  if (error) throw fromPostgrest(error);
  const rows: ReportRow[] = reportRowsSchema.parse(data).map((r) => ({
    periodStart: r.period_start.slice(0, 10),
    userId: r.user_id,
    employeeName: r.employee_name,
    weeklyTargetHours: r.weekly_target_hours,
    entries: Math.trunc(r.entries),
    workedMinutes: Math.trunc(r.worked_minutes),
    overtimeMinutes: Math.trunc(r.overtime_minutes),
    lateArrivals: Math.trunc(r.late_arrivals),
  }));
  const totals = rows.reduce(
    (acc, r) => ({
      entries: acc.entries + r.entries,
      workedMinutes: acc.workedMinutes + r.workedMinutes,
      overtimeMinutes: acc.overtimeMinutes + r.overtimeMinutes,
      lateArrivals: acc.lateArrivals + r.lateArrivals,
    }),
    { entries: 0, workedMinutes: 0, overtimeMinutes: 0, lateArrivals: 0 },
  );
  return { from: query.from, to: query.to, groupBy: query.groupBy, rows, totals };
}

function csvCell(value: string | number): string {
  const text = String(value);
  // Quote when needed and neutralise spreadsheet formula injection.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

const hours = (minutes: number): string => (minutes / 60).toFixed(2);

export function toCsv(summary: ReportSummary): string {
  const header = ['period', 'employee', 'entries', 'worked_hours', 'overtime_hours', 'late_arrivals'];
  const lines = summary.rows.map((r) =>
    [r.periodStart, r.employeeName, r.entries, hours(r.workedMinutes), hours(r.overtimeMinutes), r.lateArrivals]
      .map(csvCell)
      .join(','),
  );
  return `${[header.join(','), ...lines].join('\r\n')}\r\n`;
}

/** Stores the CSV in the private `exports` bucket under the admin's folder (caller JWT, admin-only policy). */
export async function storeExport(db: SupabaseClient, userId: string, csv: string): Promise<string> {
  const path = `${userId}/${new Date().toISOString().replace(/[:.]/g, '-')}-report.csv`;
  const { error } = await db.storage
    .from(EXPORT_BUCKET)
    .upload(path, Buffer.from(csv, 'utf8'), { contentType: 'text/csv', upsert: false });
  if (error) {
    const internal = new AppError('INTERNAL_ERROR', 'Could not store the export');
    internal.cause = error;
    throw internal;
  }
  return path;
}
