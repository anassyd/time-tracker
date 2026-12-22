# Time Tracker — Build Plan

Source of truth: `docs/Time_Tracker_Task.pdf`. Gaps → `docs/DECISIONS.md`.

## Architecture
- **backend/** Fastify 5 + Zod (fastify-type-provider-zod). Every request uses a per-request Supabase client carrying the caller's JWT, so RLS applies. Writes with invariants go through Postgres functions (`clock_in`, `clock_out`, `start_break`, `end_break`, `correct_entry`, `approve_entry`). Reads use the `time_entry_details` view (security_invoker) and `report_summary()`.
- **backend/supabase/** one migration: tables, constraints, partial unique indexes (one open entry per user, one running break per entry), RLS, `app_role` Custom Access Token Hook, private Storage buckets `avatars` / `exports`, Realtime publication.
- **shared/** Zod schemas + error codes = the contract. Built to `dist/` (ESM) and imported by all three apps.
- **mobile/** Expo SDK 58, Expo Router tabs Clock · Shifts · History · Profile, SecureStore token, TanStack Query, en/ar + RTL.
- **dashboard/** React 19 + Vite + Tailwind 4, supabase-js sign-in (admins only), TanStack Query against the API, sonner toasts, en/ar + RTL, Realtime "clocked in now" board.

## Routes (contract)
`POST /auth/register|login|forgot-password` · `GET /auth/me` · `PUT /auth/me/avatar` ·
`GET /shifts/my` · `GET|POST /shifts` · `PATCH /shifts/:id` ·
`POST /time-entries/clock-in|clock-out` · `POST /time-entries/:id/breaks` · `PATCH /breaks/:id/end` ·
`GET /time-entries/my` · `GET /time-entries` · `PATCH /time-entries/:id` · `PATCH /time-entries/:id/approve` ·
`GET /reports/summary` · `GET /reports/export` · `GET /break-rules` (D-08) · `GET /health`.
Owner extension (D-32): `GET|POST /employees` · `DELETE /employees/:id`.

## Order & ownership
1. Scaffold + migration + shared contract — main session (done first, frozen).
2. In parallel, on disjoint folders: `backend/src`, `backend/scripts` (seed, smoke) → backend-developer · `mobile/**` → mobile-developer · `dashboard/**` → frontend-developer.
3. Gates: typecheck + build for each project, API smoke test against the local stack (`npm run smoke -w backend`).
4. READMEs, `.env.example`, demo credentials in the root README.

## Local ports
Supabase API 55321 · DB 55322 · Studio 55323 · Mailpit 55324 · API 3000 · Dashboard 5173.
