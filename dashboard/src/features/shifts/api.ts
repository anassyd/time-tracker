import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import { shiftListResponseSchema, shiftResponseSchema } from '@time-tracker/shared';
import type { CreateShiftInput, Shift, ShiftList, UpdateShiftInput } from '@time-tracker/shared';
import { apiRequest } from '../../lib/api/client';

export const shiftsKey = ['shifts'] as const;

export function useWeekShifts(weekStart: string): UseQueryResult<ShiftList> {
  return useQuery({
    queryKey: [...shiftsKey, { weekStart }],
    queryFn: () => apiRequest('/shifts', shiftListResponseSchema, { query: { weekStart } }),
    placeholderData: keepPreviousData,
  });
}

export function useCreateShift(): UseMutationResult<Shift, Error, CreateShiftInput> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => apiRequest('/shifts', shiftResponseSchema, { method: 'POST', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: shiftsKey }),
  });
}

export function useUpdateShift(): UseMutationResult<Shift, Error, { id: string; input: UpdateShiftInput }> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) =>
      apiRequest(`/shifts/${encodeURIComponent(id)}`, shiftResponseSchema, { method: 'PATCH', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: shiftsKey }),
  });
}
