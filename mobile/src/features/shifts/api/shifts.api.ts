import { type Shift, shiftListResponseSchema } from '@time-tracker/shared';
import { useQuery } from '@tanstack/react-query';

import { apiRequest } from '@/lib/api/client';
import { addDays, facilityToday } from '@/lib/time';

/** Upcoming window shown in the Shifts tab. */
export const UPCOMING_DAYS = 27;

export const shiftKeys = {
  upcoming: (from: string, to: string) => ['shifts', 'my', from, to] as const,
};

export async function fetchMyShifts(from: string, to: string): Promise<Shift[]> {
  const list = await apiRequest('/shifts/my', { query: { from, to }, schema: shiftListResponseSchema });
  return [...list.items].sort((a, b) => Date.parse(a.plannedStart) - Date.parse(b.plannedStart));
}

export function useUpcomingShifts() {
  const from = facilityToday();
  const to = addDays(from, UPCOMING_DAYS);
  return useQuery({ queryKey: shiftKeys.upcoming(from, to), queryFn: () => fetchMyShifts(from, to) });
}
