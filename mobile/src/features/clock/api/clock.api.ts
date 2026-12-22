import {
  type Break,
  type BreakRule,
  breakResponseSchema,
  breakRuleListResponseSchema,
  type Shift,
  shiftListResponseSchema,
  type TimeEntry,
  timeEntryPageResponseSchema,
  timeEntryResponseSchema,
} from '@time-tracker/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { apiRequest } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';
import { facilityToday } from '@/lib/time';

export const clockKeys = {
  all: ['clock'] as const,
  openEntry: ['clock', 'open-entry'] as const,
  today: (date: string) => ['clock', 'today', date] as const,
  todayShifts: (date: string) => ['clock', 'today-shifts', date] as const,
  breakRules: ['break-rules'] as const,
};

/** Keys that must be refetched after any clock/break action. */
const AFFECTED_KEYS = [clockKeys.all, ['time-entries'] as const];

export async function fetchOpenEntry(): Promise<TimeEntry | null> {
  const page = await apiRequest('/time-entries/my', {
    query: { open: 'true', page: 1, pageSize: 1 },
    schema: timeEntryPageResponseSchema,
  });
  return page.items[0] ?? null;
}

export async function fetchEntriesOn(date: string): Promise<TimeEntry[]> {
  const page = await apiRequest('/time-entries/my', {
    query: { from: date, to: date, page: 1, pageSize: 20 },
    schema: timeEntryPageResponseSchema,
  });
  return page.items;
}

export async function fetchShiftsOn(date: string): Promise<Shift[]> {
  const list = await apiRequest('/shifts/my', { query: { from: date, to: date }, schema: shiftListResponseSchema });
  return list.items;
}

export async function fetchBreakRules(): Promise<BreakRule[]> {
  const list = await apiRequest('/break-rules', { schema: breakRuleListResponseSchema });
  return [...list.items].sort((a, b) => a.minWorkMinutes - b.minWorkMinutes);
}

// Clock and break actions send an empty body: timestamps are set by the server.
export function clockIn(): Promise<TimeEntry> {
  return apiRequest('/time-entries/clock-in', { method: 'POST', body: {}, schema: timeEntryResponseSchema });
}

export function clockOut(): Promise<TimeEntry> {
  return apiRequest('/time-entries/clock-out', { method: 'POST', body: {}, schema: timeEntryResponseSchema });
}

export function startBreak(entryId: string): Promise<Break> {
  return apiRequest(`/time-entries/${encodeURIComponent(entryId)}/breaks`, {
    method: 'POST',
    body: {},
    schema: breakResponseSchema,
  });
}

export function endBreak(breakId: string): Promise<Break> {
  return apiRequest(`/breaks/${encodeURIComponent(breakId)}/end`, {
    method: 'PATCH',
    body: {},
    schema: breakResponseSchema,
  });
}

export function useOpenEntry() {
  return useQuery({ queryKey: clockKeys.openEntry, queryFn: fetchOpenEntry });
}

export function useTodayEntries() {
  const today = facilityToday();
  return useQuery({ queryKey: clockKeys.today(today), queryFn: () => fetchEntriesOn(today) });
}

export function useTodayShifts() {
  const today = facilityToday();
  return useQuery({ queryKey: clockKeys.todayShifts(today), queryFn: () => fetchShiftsOn(today) });
}

export function useBreakRules() {
  return useQuery({ queryKey: clockKeys.breakRules, queryFn: fetchBreakRules, staleTime: 10 * 60_000 });
}

/**
 * Shared mutation wiring: after success *or* failure we refetch the server state instead of retrying,
 * so a lost response (network error) never causes a duplicate clock action.
 */
function useClockMutation<TVariables, TResult>(mutationFn: (variables: TVariables) => Promise<TResult>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: async (_data, error) => {
      if (error && !isApiError(error)) return;
      await Promise.all(AFFECTED_KEYS.map((queryKey) => qc.invalidateQueries({ queryKey })));
    },
  });
}

export function useClockIn() {
  return useClockMutation<void, TimeEntry>(() => clockIn());
}

export function useClockOut() {
  return useClockMutation<void, TimeEntry>(() => clockOut());
}

export function useStartBreak() {
  return useClockMutation<string, Break>(startBreak);
}

export function useEndBreak() {
  return useClockMutation<string, Break>(endBreak);
}
