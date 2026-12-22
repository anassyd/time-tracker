import { z } from 'zod';
import { emptyBodySchema } from '@time-tracker/shared';
import type { Break, BreakRule, Profile, Shift, TimeEntry } from '@time-tracker/shared';
import { toIso, toIsoOrNull } from './time.js';

/** Row schemas: supabase-js has no generated types here, so rows are validated at the boundary. */
const num = z.coerce.number();

export const profileRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.enum(['employee', 'admin']),
  weekly_target_hours: num,
  avatar_path: z.string().nullable(),
  created_at: z.string(),
});
export type ProfileRow = z.infer<typeof profileRowSchema>;

export function toProfile(row: ProfileRow, avatarUrl: string | null): Profile {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    weeklyTargetHours: row.weekly_target_hours,
    avatarUrl,
    createdAt: toIso(row.created_at),
  };
}

export const shiftRowSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  planned_start: z.string(),
  planned_end: z.string(),
  location: z.string(),
  status: z.enum(['planned', 'cancelled']),
  created_at: z.string(),
  profiles: z.object({ name: z.string() }).nullable().optional(),
});
export type ShiftRow = z.infer<typeof shiftRowSchema>;
export const SHIFT_SELECT = 'id, user_id, planned_start, planned_end, location, status, created_at, profiles(name)';

export function toShift(row: ShiftRow): Shift {
  return {
    id: row.id,
    userId: row.user_id,
    employeeName: row.profiles?.name ?? null,
    plannedStart: toIso(row.planned_start),
    plannedEnd: toIso(row.planned_end),
    location: row.location,
    status: row.status,
    createdAt: toIso(row.created_at),
  };
}

export const breakRowSchema = z.object({
  id: z.string(),
  time_entry_id: z.string(),
  start_at: z.string(),
  end_at: z.string().nullable(),
});
export type BreakRow = z.infer<typeof breakRowSchema>;
export const BREAK_SELECT = 'id, time_entry_id, start_at, end_at';

export function toBreak(row: BreakRow): Break {
  return {
    id: row.id,
    timeEntryId: row.time_entry_id,
    startAt: toIso(row.start_at),
    endAt: toIsoOrNull(row.end_at),
  };
}

export const entryDetailRowSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  employee_name: z.string(),
  shift_id: z.string().nullable(),
  shift_planned_start: z.string().nullable(),
  shift_planned_end: z.string().nullable(),
  shift_location: z.string().nullable(),
  clock_in: z.string(),
  clock_out: z.string().nullable(),
  status: z.enum(['pending', 'approved', 'corrected']),
  corrected_by: z.string().nullable(),
  corrected_by_name: z.string().nullable(),
  correction_note: z.string().nullable(),
  auto_break_minutes: num,
  work_date: z.string(),
  break_minutes: num,
  worked_minutes: num,
  overtime_minutes: num,
  late_minutes: num,
  is_late: z.boolean(),
  is_on_break: z.boolean(),
});
export type EntryDetailRow = z.infer<typeof entryDetailRowSchema>;
export const ENTRY_SELECT =
  'id, user_id, employee_name, shift_id, shift_planned_start, shift_planned_end, shift_location, clock_in, clock_out, status, corrected_by, corrected_by_name, correction_note, auto_break_minutes, work_date, break_minutes, worked_minutes, overtime_minutes, late_minutes, is_late, is_on_break';

export function toTimeEntry(row: EntryDetailRow, breaks: BreakRow[]): TimeEntry {
  const shift =
    row.shift_id !== null && row.shift_planned_start !== null && row.shift_planned_end !== null
      ? {
          id: row.shift_id,
          plannedStart: toIso(row.shift_planned_start),
          plannedEnd: toIso(row.shift_planned_end),
          location: row.shift_location ?? '',
        }
      : null;
  return {
    id: row.id,
    userId: row.user_id,
    employeeName: row.employee_name,
    shift,
    clockIn: toIso(row.clock_in),
    clockOut: toIsoOrNull(row.clock_out),
    status: row.status,
    correctedBy: row.corrected_by,
    correctedByName: row.corrected_by_name,
    correctionNote: row.correction_note,
    workDate: row.work_date,
    breaks: breaks
      .filter((b) => b.time_entry_id === row.id)
      .sort((a, b) => Date.parse(a.start_at) - Date.parse(b.start_at))
      .map(toBreak),
    breakMinutes: Math.trunc(row.break_minutes),
    autoBreakMinutes: Math.trunc(row.auto_break_minutes),
    workedMinutes: Math.trunc(row.worked_minutes),
    overtimeMinutes: Math.trunc(row.overtime_minutes),
    lateMinutes: Math.trunc(row.late_minutes),
    isLate: row.is_late,
    isOnBreak: row.is_on_break,
  };
}

export const breakRuleRowSchema = z.object({
  id: z.string(),
  min_work_minutes: num,
  required_break_minutes: num,
});

export function toBreakRule(row: z.infer<typeof breakRuleRowSchema>): BreakRule {
  return {
    id: row.id,
    minWorkMinutes: row.min_work_minutes,
    requiredBreakMinutes: row.required_break_minutes,
  };
}

/** Row returned by the RPCs that yield a time_entries / breaks row (only the id is needed). */
export const idRowSchema = z.object({ id: z.string() });

/** Action routes (clock, break, approve) take no body: Fastify passes null when none is sent. */
export const noBodySchema = emptyBodySchema.nullish();
