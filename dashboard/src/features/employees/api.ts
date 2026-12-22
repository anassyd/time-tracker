import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import { employeeListResponseSchema, employeeResponseSchema } from '@time-tracker/shared';
import type { CreateEmployeeInput, Employee, EmployeeList, UpdateEmployeeInput } from '@time-tracker/shared';
import { apiRequest } from '../../lib/api/client';

/** Same prefix as useEmployees (['employees']) so the filter dropdowns refresh too. */
export const accountsKey = ['employees', 'accounts'] as const;

export function useAccounts(): UseQueryResult<EmployeeList> {
  return useQuery({
    queryKey: accountsKey,
    queryFn: () => apiRequest('/employees', employeeListResponseSchema),
  });
}

export function useInviteEmployee(): UseMutationResult<Employee, Error, CreateEmployeeInput> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input) => apiRequest('/employees', employeeResponseSchema, { method: 'POST', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['employees'] }),
  });
}

export function useDeleteEmployee(): UseMutationResult<Employee, Error, string> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) =>
      apiRequest(`/employees/${encodeURIComponent(id)}`, employeeResponseSchema, { method: 'DELETE' }),
    // Deleting an employee also removes their shifts and entries, so every view must refetch.
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export function useUpdateEmployee(): UseMutationResult<Employee, Error, { id: string; input: UpdateEmployeeInput }> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) =>
      apiRequest(`/employees/${encodeURIComponent(id)}`, employeeResponseSchema, { method: 'PATCH', body: input }),
    // Names and weekly targets appear in entries, shifts and reports too.
    onSuccess: () => queryClient.invalidateQueries(),
  });
}
