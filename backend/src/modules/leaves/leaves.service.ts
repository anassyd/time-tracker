import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
import { LEAVE_TYPES } from '@time-tracker/shared';
import type { CreateLeaveInput, Leave, ListLeavesQuery, UpdateLeaveInput } from '@time-tracker/shared';
import { AppError, fromPostgrest } from '../../lib/errors.js';
import { toIso } from '../../lib/time.js';

const LEAVE_SELECT =
  'id, user_id, type, start_date, end_date, note, created_at, employee:profiles!leaves_user_id_fkey(name), creator:profiles!leaves_created_by_fkey(name)';

const nameRef = z.object({ name: z.string() }).nullable();
const leaveRowSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  type: z.enum(LEAVE_TYPES),
  start_date: z.string(),
  end_date: z.string(),
  note: z.string().nullable(),
  created_at: z.string(),
  employee: nameRef,
  creator: nameRef,
});
type LeaveRow = z.infer<typeof leaveRowSchema>;

function toLeave(row: LeaveRow): Leave {
  return {
    id: row.id,
    userId: row.user_id,
    employeeName: row.employee?.name ?? '',
    type: row.type,
    startDate: row.start_date,
    endDate: row.end_date,
    note: row.note,
    createdByName: row.creator?.name ?? null,
    createdAt: toIso(row.created_at),
  };
}

/** Leaves that overlap [from, to] (inclusive); either bound may be omitted. Read with the caller's JWT (RLS). */
export async function listLeaves(db: SupabaseClient, query: ListLeavesQuery): Promise<Leave[]> {
  if (query.from && query.to && query.to < query.from) {
    throw new AppError('INVALID_TIME_RANGE', 'to must not be before from');
  }
  let builder = db.from('leaves').select(LEAVE_SELECT);
  if (query.userId) builder = builder.eq('user_id', query.userId);
  if (query.to) builder = builder.lte('start_date', query.to);
  if (query.from) builder = builder.gte('end_date', query.from);
  const { data, error } = await builder.order('start_date', { ascending: false }).limit(1000);
  if (error) throw fromPostgrest(error);
  return z.array(leaveRowSchema).parse(data).map(toLeave);
}

async function findLeave(db: SupabaseClient, id: string): Promise<LeaveRow> {
  const { data, error } = await db.from('leaves').select(LEAVE_SELECT).eq('id', id).maybeSingle();
  if (error) throw fromPostgrest(error, 'LEAVE_NOT_FOUND');
  if (!data) throw new AppError('LEAVE_NOT_FOUND', 'Leave not found');
  return leaveRowSchema.parse(data);
}

/** One employee can't have two leaves on the same day; checked before every write. */
async function assertNoOverlap(
  db: SupabaseClient,
  userId: string,
  startDate: string,
  endDate: string,
  excludeId?: string,
): Promise<void> {
  let builder = db
    .from('leaves')
    .select('id')
    .eq('user_id', userId)
    .lte('start_date', endDate)
    .gte('end_date', startDate);
  if (excludeId) builder = builder.neq('id', excludeId);
  const { data, error } = await builder.limit(1);
  if (error) throw fromPostgrest(error);
  if (data.length > 0) {
    throw new AppError('LEAVE_OVERLAP', 'This employee already has a leave on these dates');
  }
}

export async function createLeave(db: SupabaseClient, input: CreateLeaveInput): Promise<Leave> {
  // The employee must be visible to the caller (admin RLS) — a clear 404 instead of an FK error.
  const { data: employee, error: employeeError } = await db
    .from('profiles')
    .select('id')
    .eq('id', input.userId)
    .maybeSingle();
  if (employeeError) throw fromPostgrest(employeeError);
  if (!employee) throw new AppError('EMPLOYEE_NOT_FOUND', 'Employee not found');

  await assertNoOverlap(db, input.userId, input.startDate, input.endDate);
  const { data, error } = await db
    .from('leaves')
    .insert({
      user_id: input.userId,
      type: input.type,
      start_date: input.startDate,
      end_date: input.endDate,
      note: input.note ? input.note : null,
    })
    .select(LEAVE_SELECT)
    .single();
  if (error) throw fromPostgrest(error, 'EMPLOYEE_NOT_FOUND');
  return toLeave(leaveRowSchema.parse(data));
}

export async function updateLeave(db: SupabaseClient, id: string, input: UpdateLeaveInput): Promise<Leave> {
  const current = await findLeave(db, id);
  const startDate = input.startDate ?? current.start_date;
  const endDate = input.endDate ?? current.end_date;
  if (endDate < startDate) {
    throw new AppError('INVALID_TIME_RANGE', 'End date must not be before start date');
  }
  await assertNoOverlap(db, current.user_id, startDate, endDate, id);

  const patch: Record<string, string | null> = {};
  if (input.type !== undefined) patch.type = input.type;
  if (input.startDate !== undefined) patch.start_date = input.startDate;
  if (input.endDate !== undefined) patch.end_date = input.endDate;
  if (input.note !== undefined) patch.note = input.note ? input.note : null;

  const { data, error } = await db.from('leaves').update(patch).eq('id', id).select(LEAVE_SELECT).maybeSingle();
  if (error) throw fromPostgrest(error, 'LEAVE_NOT_FOUND');
  if (!data) throw new AppError('LEAVE_NOT_FOUND', 'Leave not found');
  return toLeave(leaveRowSchema.parse(data));
}

export async function deleteLeave(db: SupabaseClient, id: string): Promise<Leave> {
  const current = await findLeave(db, id);
  const { error } = await db.from('leaves').delete().eq('id', id);
  if (error) throw fromPostgrest(error, 'LEAVE_NOT_FOUND');
  return toLeave(current);
}
