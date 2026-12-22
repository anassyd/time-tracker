import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  CreateShiftInput,
  ListShiftsQuery,
  MyShiftsQuery,
  Shift,
  UpdateShiftInput,
} from '@time-tracker/shared';
import { AppError, fromPostgrest } from '../../lib/errors.js';
import { SHIFT_SELECT, shiftRowSchema, toShift } from '../../lib/mappers.js';
import { addDays, dateInTz, mondayOf, zonedTimeToUtc } from '../../lib/time.js';

const shiftRowsSchema = z.array(shiftRowSchema);
const MAX_RANGE_DAYS = 400;

/** Inclusive facility-timezone date range → [startUtc, endUtc) instants. */
function rangeBounds(from: string, to: string): { start: string; end: string } {
  if (to < from) throw new AppError('INVALID_TIME_RANGE', 'to must not be before from');
  if (Date.parse(to) - Date.parse(from) > MAX_RANGE_DAYS * 86_400_000) {
    throw new AppError('INVALID_TIME_RANGE', 'The date range is too long');
  }
  return { start: zonedTimeToUtc(from).toISOString(), end: zonedTimeToUtc(addDays(to, 1)).toISOString() };
}

/** Own shifts (RLS limits rows to the caller); default today .. today+13. Cancelled shifts are included with their status. */
export async function listMyShifts(db: SupabaseClient, userId: string, query: MyShiftsQuery): Promise<Shift[]> {
  const from = query.from ?? dateInTz();
  const to = query.to ?? addDays(from, 13);
  const { start, end } = rangeBounds(from, to);
  const { data, error } = await db
    .from('shifts')
    .select(SHIFT_SELECT)
    .eq('user_id', userId)
    .gte('planned_start', start)
    .lt('planned_start', end)
    .order('planned_start', { ascending: true })
    .limit(500);
  if (error) throw fromPostgrest(error);
  return shiftRowsSchema.parse(data).map(toShift);
}

/** Admin list: by employee and week (weekStart → 7 days) or date range; default = current week. */
export async function listShifts(db: SupabaseClient, query: ListShiftsQuery): Promise<Shift[]> {
  let from: string;
  let to: string;
  if (query.weekStart) {
    from = query.weekStart;
    to = addDays(query.weekStart, 6);
  } else if (query.from || query.to) {
    from = query.from ?? query.to ?? dateInTz();
    to = query.to ?? addDays(from, 6);
  } else {
    from = mondayOf(dateInTz());
    to = addDays(from, 6);
  }
  const { start, end } = rangeBounds(from, to);
  let builder = db
    .from('shifts')
    .select(SHIFT_SELECT)
    .gte('planned_start', start)
    .lt('planned_start', end);
  if (query.userId) builder = builder.eq('user_id', query.userId);
  if (query.includeCancelled !== 'true') builder = builder.eq('status', 'planned');
  const { data, error } = await builder.order('planned_start', { ascending: true }).limit(2000);
  if (error) throw fromPostgrest(error);
  return shiftRowsSchema.parse(data).map(toShift);
}

export async function createShift(db: SupabaseClient, input: CreateShiftInput): Promise<Shift> {
  const { data, error } = await db
    .from('shifts')
    .insert({
      user_id: input.userId,
      planned_start: input.plannedStart,
      planned_end: input.plannedEnd,
      location: input.location,
    })
    .select(SHIFT_SELECT)
    .single();
  if (error) throw fromPostgrest(error, 'EMPLOYEE_NOT_FOUND');
  return toShift(shiftRowSchema.parse(data));
}

export async function updateShift(db: SupabaseClient, id: string, input: UpdateShiftInput): Promise<Shift> {
  const patch: Record<string, string> = {};
  if (input.userId !== undefined) patch['user_id'] = input.userId;
  if (input.plannedStart !== undefined) patch['planned_start'] = input.plannedStart;
  if (input.plannedEnd !== undefined) patch['planned_end'] = input.plannedEnd;
  if (input.location !== undefined) patch['location'] = input.location;
  if (input.status !== undefined) patch['status'] = input.status;

  const { data, error } = await db.from('shifts').update(patch).eq('id', id).select(SHIFT_SELECT).maybeSingle();
  if (error) {
    // 23514 here = planned_end <= planned_start after merging with the stored value.
    if (error.code === '23514') throw new AppError('INVALID_TIME_RANGE', 'plannedEnd must be after plannedStart (max 24 h)');
    throw fromPostgrest(error, error.code === '23503' ? 'EMPLOYEE_NOT_FOUND' : 'SHIFT_NOT_FOUND');
  }
  if (!data) throw new AppError('SHIFT_NOT_FOUND', 'Shift not found');
  return toShift(shiftRowSchema.parse(data));
}
