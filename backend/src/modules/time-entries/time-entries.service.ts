import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  Break,
  CorrectTimeEntryInput,
  ListTimeEntriesQuery,
  TimeEntry,
  TimeEntryPage,
} from '@time-tracker/shared';
import { AppError, fromPostgrest } from '../../lib/errors.js';
import {
  BREAK_SELECT,
  ENTRY_SELECT,
  breakRowSchema,
  entryDetailRowSchema,
  idRowSchema,
  toBreak,
  toTimeEntry,
} from '../../lib/mappers.js';

const entryRowsSchema = z.array(entryDetailRowSchema);
const breakRowsSchema = z.array(breakRowSchema);

/** Reads entries from the time_entry_details view (security_invoker → RLS) plus their breaks in one query. */
async function hydrate(db: SupabaseClient, rows: unknown): Promise<TimeEntry[]> {
  const entries = entryRowsSchema.parse(rows);
  if (entries.length === 0) return [];
  const { data, error } = await db
    .from('breaks')
    .select(BREAK_SELECT)
    .in(
      'time_entry_id',
      entries.map((e) => e.id),
    );
  if (error) throw fromPostgrest(error);
  const breaks = breakRowsSchema.parse(data);
  return entries.map((e) => toTimeEntry(e, breaks));
}

export async function getEntry(db: SupabaseClient, id: string): Promise<TimeEntry> {
  const { data, error } = await db.from('time_entry_details').select(ENTRY_SELECT).eq('id', id).limit(1);
  if (error) throw fromPostgrest(error, 'ENTRY_NOT_FOUND');
  const [entry] = await hydrate(db, data);
  if (!entry) throw new AppError('ENTRY_NOT_FOUND', 'Time entry not found');
  return entry;
}

/** Calls an RPC returning a time_entries row and re-reads the full entry from the view. */
async function rpcEntry(db: SupabaseClient, fn: string, args?: Record<string, unknown>): Promise<TimeEntry> {
  const { data, error } = await db.rpc(fn, args);
  if (error) throw fromPostgrest(error, 'ENTRY_NOT_FOUND');
  return getEntry(db, idRowSchema.parse(data).id);
}

/** Server timestamp and the one-open-entry invariant are enforced in SQL. */
export function clockIn(db: SupabaseClient): Promise<TimeEntry> {
  return rpcEntry(db, 'clock_in');
}

/** Ends a running break and applies break rules in SQL (G-04). */
export function clockOut(db: SupabaseClient): Promise<TimeEntry> {
  return rpcEntry(db, 'clock_out');
}

export function correctEntry(db: SupabaseClient, id: string, input: CorrectTimeEntryInput): Promise<TimeEntry> {
  return rpcEntry(db, 'correct_entry', {
    p_entry_id: id,
    p_note: input.correctionNote,
    p_clock_in: input.clockIn ?? null,
    p_clock_out: input.clockOut ?? null,
  });
}

export function approveEntry(db: SupabaseClient, id: string): Promise<TimeEntry> {
  return rpcEntry(db, 'approve_entry', { p_entry_id: id });
}

async function rpcBreak(db: SupabaseClient, fn: string, args: Record<string, unknown>): Promise<Break> {
  const { data, error } = await db.rpc(fn, args);
  if (error) throw fromPostgrest(error);
  return toBreak(breakRowSchema.parse(data));
}

export function startBreak(db: SupabaseClient, entryId: string): Promise<Break> {
  return rpcBreak(db, 'start_break', { p_entry_id: entryId });
}

export function endBreak(db: SupabaseClient, breakId: string): Promise<Break> {
  return rpcBreak(db, 'end_break', { p_break_id: breakId });
}

/** Paginated list, newest first. RLS limits employees to their own rows; `onlyUserId` narrows further. */
export async function listEntries(
  db: SupabaseClient,
  query: ListTimeEntriesQuery,
  onlyUserId?: string,
): Promise<TimeEntryPage> {
  const offset = (query.page - 1) * query.pageSize;
  let builder = db.from('time_entry_details').select(ENTRY_SELECT, { count: 'exact' });
  const userId = onlyUserId ?? query.userId;
  if (userId) builder = builder.eq('user_id', userId);
  if (query.from) builder = builder.gte('work_date', query.from);
  if (query.to) builder = builder.lte('work_date', query.to);
  if (query.status) builder = builder.eq('status', query.status);
  if (query.open === 'true') builder = builder.is('clock_out', null);
  if (query.open === 'false') builder = builder.not('clock_out', 'is', null);
  const { data, error, count } = await builder
    .order('clock_in', { ascending: false })
    .range(offset, offset + query.pageSize - 1);
  if (error) {
    // PGRST103: requested range beyond the end → empty page.
    if (error.code === 'PGRST103') return { items: [], page: query.page, pageSize: query.pageSize, total: count ?? 0 };
    throw fromPostgrest(error);
  }
  return { items: await hydrate(db, data), page: query.page, pageSize: query.pageSize, total: count ?? 0 };
}
