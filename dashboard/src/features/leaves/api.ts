import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import { leaveListResponseSchema, leaveResponseSchema } from '@time-tracker/shared';
import type { CreateLeaveInput, Leave, LeaveList, ListLeavesQuery, UpdateLeaveInput } from '@time-tracker/shared';
import { apiRequest } from '../../lib/api/client';

const leavesKey = ['leaves'] as const;

function toQueryString(query: ListLeavesQuery): string {
  const params = new URLSearchParams();
  if (query.userId) params.set('userId', query.userId);
  if (query.from) params.set('from', query.from);
  if (query.to) params.set('to', query.to);
  const text = params.toString();
  return text ? `?${text}` : '';
}

export function useLeaves(query: ListLeavesQuery): UseQueryResult<LeaveList> {
  return useQuery({
    queryKey: [...leavesKey, query],
    queryFn: () => apiRequest(`/leaves${toQueryString(query)}`, leaveListResponseSchema),
  });
}

export function useCreateLeave(): UseMutationResult<Leave, Error, CreateLeaveInput> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => apiRequest('/leaves', leaveResponseSchema, { method: 'POST', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: leavesKey }),
  });
}

export function useUpdateLeave(): UseMutationResult<Leave, Error, { id: string; input: UpdateLeaveInput }> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) =>
      apiRequest(`/leaves/${encodeURIComponent(id)}`, leaveResponseSchema, { method: 'PATCH', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: leavesKey }),
  });
}

export function useDeleteLeave(): UseMutationResult<Leave, Error, string> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => apiRequest(`/leaves/${encodeURIComponent(id)}`, leaveResponseSchema, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: leavesKey }),
  });
}
