---
name: testing-and-quality
description: Testing strategy and execution for this repo — pgTAP database tests via supabase test db, Vitest unit + integration tests for the Fastify backend (app.inject against local Supabase), jest-expo + React Native Testing Library for mobile, Vitest + Testing Library for the dashboard, regression tests, and the quality-gate commands. Use when writing tests, verifying a bug, or running gates before marking work done.
---

# Testing & Quality

> **Autonomous delivery mode (`CLAUDE.md` §1):** don't stop for approval, don't ask the owner questions, and don't write long PRD/design documents. Use the G-xx defaults in `CLAUDE.md` or the simplest reasonable option, record it in one line in `docs/DECISIONS.md`, and keep building. Gates: typecheck + build + an API smoke test. Hard limits (`CLAUDE.md` §12) still apply.

Rules: `.claude/rules/testing.md`. Strategy: `docs/architecture/TESTING_STRATEGY.md`.

## Where each test lives
| Level | Tool | Location |
|---|---|---|
| DB (RLS, functions, invariants, time logic) | pgTAP via `npx supabase test db` | `backend/supabase/tests/*.test.sql` |
| Backend unit | Vitest | `backend/src/**/*.test.ts` |
| Backend integration (HTTP → DB) | Vitest + `app.inject()` + the local Supabase | `backend/test/*.test.ts` |
| Mobile | jest-expo + `@testing-library/react-native` | `mobile/src/**/__tests__/` |
| Dashboard | Vitest + `@testing-library/react` | `dashboard/src/**/*.test.tsx` |

## pgTAP pattern
```sql
begin;
select plan(3);
-- fixtures (as postgres): users in auth.users, profiles via trigger, shifts, break_rules
select tests.authenticate_as('employee-1');     -- helper: set local role authenticated + request.jwt.claims
select lives_ok($$ select public.clock_in() $$, 'first clock-in works');
select throws_ok($$ select public.clock_in() $$, 'P0001', 'ENTRY_ALREADY_OPEN', 'second clock-in is rejected');
select throws_ok($$ insert into public.time_entries (user_id, clock_in) values (auth.uid(), now()) $$, '42501', null, 'no direct writes');
select * from finish();
rollback;
```
(Define helpers like `tests.authenticate_as` in a `00_helpers.test.sql`-style setup, or inline `set local role authenticated; set local request.jwt.claims = '…';`.)

## Backend integration pattern
- `test/helpers/setup.ts`: read the local URL and keys (env from `supabase status`), create users through the Auth admin API, sign in to get real JWTs, and call `buildApp()`.
- Each test file creates its own data with unique names, so tests don't depend on order, and **deletes everything it created** in `afterAll` (users through the Auth admin API, plus their shifts, entries and Storage objects), so test data never shows up in the demo.

## Gate commands
```bash
npm run typecheck --workspaces --if-present
npm run lint --workspaces --if-present
(cd backend && npx supabase test db)
npm test --workspaces --if-present
npm run build --workspaces --if-present
npm audit --omit=dev
```

## Report template
```
| Gate | Project | Command | Result |
| Typecheck | backend | npm run typecheck -w backend | ✅ 0 errors |
| DB tests | backend | npx supabase test db | ✅ 64/64 |
| Integration | backend | npm test -w backend | ❌ 1 failed: … |
| Mobile build | mobile | npx expo export | ⏭ not yet scaffolded |
| API smoke | backend | login → clock-in → break → clock-out → approve | ✅ |
```

## Rules
Every acceptance criterion maps to a test. The gates are run in this session with their real output shown. No skipped or weakened tests. Report failures honestly.
