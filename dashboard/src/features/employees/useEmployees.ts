import { useQuery } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';
import { z } from 'zod';
import { roleSchema } from '@time-tracker/shared';
import { supabase } from '../../lib/supabase';
import { ApiError } from '../../lib/api/client';

const employeeRowSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  role: roleSchema,
  weekly_target_hours: z.coerce.number(),
});

export interface Employee {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly weeklyTargetHours: number;
}

/** Employee list straight from `profiles` with the admin's JWT (RLS, D-19). */
async function fetchEmployees(): Promise<Employee[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id,name,email,role,weekly_target_hours')
    .eq('role', 'employee')
    .order('name');
  if (error) throw new ApiError(500, error.message);
  const rows = z.array(employeeRowSchema).parse(data);
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    weeklyTargetHours: row.weekly_target_hours,
  }));
}

export function useEmployees(): UseQueryResult<Employee[]> {
  return useQuery({ queryKey: ['employees'], queryFn: fetchEmployees, staleTime: 5 * 60_000 });
}
