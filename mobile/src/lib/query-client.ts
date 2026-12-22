import { QueryClient } from '@tanstack/react-query';

import { ApiError } from './api/errors';

const MAX_RETRIES = 2;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // 4xx errors are final; network/5xx errors get a couple of retries.
      retry: (failureCount, error) =>
        !(error instanceof ApiError && error.statusCode >= 400 && error.statusCode < 500) &&
        failureCount < MAX_RETRIES,
    },
    // Clock/break actions are never retried blindly (the server enforces the invariants).
    mutations: { retry: false },
  },
});
