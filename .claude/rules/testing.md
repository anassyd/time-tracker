---
paths:
  - "**/*.test.ts"
  - "**/*.test.tsx"
  - "**/*.test.sql"
  - "**/test/**"
  - "**/__tests__/**"
  - "**/.maestro/**"
---
# Testing Rules

**Autonomous delivery mode:** the required gates are typecheck, build and a quick API smoke test (`CLAUDE.md` §8). Everything below applies only to tests you choose to write because they're quick.

- Tests verify behaviour through public interfaces. Use Arrange–Act–Assert, one behaviour per test, and descriptive names.
- Deterministic: inject "now" (SQL functions take a `p_now` parameter, Node code takes an injected clock), no real network except the **local** Supabase stack, no order dependence.
- **Never** `.skip`, `.only`, or delete a failing test to make a gate pass.
- **Clean up:** every integration or smoke test deletes what it created (users via the Auth admin API, shifts, entries, breaks, Storage objects), so test data never appears in the demo. Use a recognisable prefix (for example `test+<uuid>@example.com`) so leftovers are easy to purge.

## Database (pgTAP)
- Files `backend/supabase/tests/*.test.sql`, run with `npx supabase test db`. Wrap each file in `begin; select plan(n); … select * from finish(); rollback;`.
- Impersonate users with `set local role authenticated; set local request.jwt.claims = '{"sub":"…","app_role":"employee",…}';`.
- Cover: RLS allow and deny per role (incl. `anon`), every SECURITY DEFINER function's success and error codes, the one-open-entry and one-running-break invariants (incl. concurrent attempts), break-rule application at clock-out, the mandatory correction note, and timezone/day-boundary edge cases for late arrivals and overtime.

## Backend (Vitest)
- Unit: pure helpers (errors, csv, time). Integration: `buildApp()` + `app.inject()` against the local Supabase stack with real users created through the Auth admin API in the test setup.
- Every route: success, 400, 401, 403, and its domain errors. A concurrency test for double clock-in.

## Mobile (jest-expo + RNTL) / Dashboard (Vitest + Testing Library)
- Query by role or label. A fresh QueryClient per test with `retry: false`. Mock the network at the API-client boundary.
- The time clock gets thorough tests: clocked-out / clocked-in / on-break states, the live timer derived from server timestamps, break-rule warnings, and auto-logout on token expiry.

## Reporting
Report real numbers from real runs. "Tests pass" without command output isn't acceptable.
