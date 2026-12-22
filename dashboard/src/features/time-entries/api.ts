import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import { timeEntryPageResponseSchema, timeEntryResponseSchema } from '@time-tracker/shared';
import type { CorrectTimeEntryInput, EntryStatus, TimeEntry, TimeEntryPage } from '@time-tracker/shared';
import { apiRequest } from '../../lib/api/client';

export interface TimeEntryFilters {
  readonly userId?: string | undefined;
  readonly from?: string | undefined;
  readonly to?: string | undefined;
  readonly status?: EntryStatus | undefined;
  readonly open?: boolean | undefined;
  readonly page?: number | undefined;
  readonly pageSize?: number | undefined;
}

export const timeEntriesKey = ['time-entries'] as const;

export function useTimeEntries(filters: TimeEntryFilters): UseQueryResult<TimeEntryPage> {
  return useQuery({
    queryKey: [...timeEntriesKey, filters],
    queryFn: () =>
      apiRequest('/time-entries', timeEntryPageResponseSchema, {
        query: {
          userId: filters.userId,
          from: filters.from,
          to: filters.to,
          status: filters.status,
          open: filters.open ? 'true' : undefined,
          page: filters.page ?? 1,
          pageSize: filters.pageSize ?? 20,
        },
      }),
    placeholderData: keepPreviousData,
  });
}

function useInvalidateEntryData(): () => Promise<void> {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: timeEntriesKey }),
      queryClient.invalidateQueries({ queryKey: ['reports'] }),
    ]);
  };
}

export function useCorrectEntry(): UseMutationResult<TimeEntry, Error, { id: string; input: CorrectTimeEntryInput }> {
  const invalidate = useInvalidateEntryData();
  return useMutation({
    mutationFn: ({ id, input }) =>
      apiRequest(`/time-entries/${encodeURIComponent(id)}`, timeEntryResponseSchema, { method: 'PATCH', body: input }),
    onSuccess: invalidate,
  });
}

export function useApproveEntry(): UseMutationResult<TimeEntry, Error, string> {
  const invalidate = useInvalidateEntryData();
  return useMutation({
    mutationFn: (id) =>
      apiRequest(`/time-entries/${encodeURIComponent(id)}/approve`, timeEntryResponseSchema, { method: 'PATCH' }),
    onSuccess: invalidate,
  });
}
