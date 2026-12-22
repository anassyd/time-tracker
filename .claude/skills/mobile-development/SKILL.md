---
name: mobile-development
description: Project conventions for building the Expo/React Native app in mobile — Expo Router structure, auth-gated route groups, TanStack Query hooks, Zustand stores, typed API client with token refresh, SecureStore, Reanimated, and mobile testing. Use when implementing or modifying mobile screens, hooks, stores or API integration. For Expo API details defer to the pre-installed expo-* skills and docs.expo.dev.
---

# Mobile Development (project conventions)

Use alongside the pre-installed skills: `expo-overview` (entry point), `expo-router`, `expo-data-fetching`, `expo-animation`, `expo-design-system`, `vercel-react-native-skills`. Check the installed SDK (`npx expo --version`, `package.json`) before using any API.

## Setup facts (verify against the docs at use time)
- Create the app: `npx create-expo-app@latest mobile` (default TypeScript template with Expo Router).
- Install libraries with `npx expo install expo-secure-store react-native-reanimated @tanstack/react-query zustand`. `zustand` and `@tanstack/react-query` are plain npm packages that `expo install` also handles.
- Reanimated 4 requires the New Architecture and `react-native-worklets`. Follow the docs for the installed version.
- Testing: `npx expo install jest-expo jest @types/jest --dev` and `@testing-library/react-native` (see https://docs.expo.dev/develop/unit-testing/).

## Feature slice layout
```
src/features/clock/
  api/clock.api.ts        // request functions (typed): clockIn, clockOut, startBreak, endBreak
  api/clock.queries.ts    // query keys + useQuery/useMutation hooks
  components/ClockButton.tsx
  store/clock-ui.store.ts // UI-only state
  types.ts
  __tests__/
```

## API client sketch (`src/lib/api/client.ts`)
```ts
export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string,
              public details?: { path: string; message: string }[]) { super(message); }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = useAuthStore.getState().accessToken;
  // Routes have no prefix (CLAUDE.md §4). Responses are validated with the shared Zod schemas.
  const res = await fetch(`${process.env.EXPO_PUBLIC_API_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }), ...init.headers },
  });
  if (res.status === 401) {   // no silent refresh (G-08)
    await signOut(); // auto-logout on expiry (spec): clears SecureStore, the auth store and the query cache
  }
  if (res.status === 204) return undefined as T;
  const body: unknown = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Spec error shape: { statusCode, error, message } + optional code/details (G-10)
    const e = (body ?? {}) as { code?: string; message?: string; details?: { path: string; message: string }[] };
    throw new ApiError(res.status, e.code ?? 'UNKNOWN', e.message ?? 'Request failed', e.details);
  }
  return body as T;
}
```

## Query hook pattern
```ts
export const entryKeys = { all: ['time-entries'] as const, my: (page: number) => [...entryKeys.all, 'my', page] as const };

export function useMyEntries(page: number) {
  return useQuery({ queryKey: entryKeys.my(page), queryFn: () => apiFetch<Paginated<TimeEntry>>(`/time-entries/my?page=${page}`) });
}
export function useClockIn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch<TimeEntry>('/time-entries/clock-in', { method: 'POST' }),   // no client timestamp
    onSuccess: () => qc.invalidateQueries({ queryKey: entryKeys.all }),
  });
}
```
QueryClient defaults: `retry: (count, err) => !(err instanceof ApiError && err.status < 500) && count < 2`.

## Auth flow
- Boot: read the access token and `expires_at` from SecureStore; if missing or expired, set `unauthenticated`, else `authenticated` (the splash screen stays visible until then).
- `src/app/_layout.tsx` gates the `(app)` and `(auth)` groups on `useAuthStore((s) => s.status)`, using `Stack.Protected` if it's supported by the installed Expo Router, else `<Redirect>`.
- Sign out: `SecureStore.deleteItemAsync`, reset the store, `queryClient.clear()`.

## Checklist (per screen or feature)
- [ ] Route file is thin. Logic lives in feature hooks.
- [ ] Pull-to-refresh, loading skeleton, empty and error+retry states are handled.
- [ ] Every string comes from the en/ar dictionary; layout works in RTL.
- [ ] Server state is in React Query only. UI state is in Zustand, with selectors.
- [ ] Tokens are only in SecureStore or in memory.
- [ ] Theme tokens only. Accessibility props are on every interactive element.
- [ ] Unbounded lists are virtualized.
- [ ] Tests cover rendering states and user interactions.

## Gates
```bash
cd mobile && npx tsc --noEmit && npx expo lint && npm test -- --watchAll=false && npx expo-doctor && npx expo export --platform android
```

## Acceptance criteria
Each PRD acceptance criterion is demonstrable, all gates pass with real output, and no mock data is left in production code paths.
