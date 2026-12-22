import { type TimeEntryPage, timeEntryPageResponseSchema } from '@time-tracker/shared';
import { useInfiniteQuery } from '@tanstack/react-query';

import { apiRequest } from '@/lib/api/client';

export const HISTORY_PAGE_SIZE = 20;

export const historyKeys = { all: ['time-entries', 'my'] as const };

export function fetchHistoryPage(page: number): Promise<TimeEntryPage> {
  return apiRequest('/time-entries/my', {
    query: { page, pageSize: HISTORY_PAGE_SIZE },
    schema: timeEntryPageResponseSchema,
  });
}

export function useHistory() {
  return useInfiniteQuery({
    queryKey: historyKeys.all,
    queryFn: ({ pageParam }) => fetchHistoryPage(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
  });
}
