# Time Tracker — Admin Dashboard

React 19 + Vite + TypeScript (strict) + Tailwind CSS 4. Sign-in and Realtime run through supabase-js (anon key only). All data comes from the Fastify API with `Authorization: Bearer <access token>`.

Design: glassmorphism UI matching the owner's reference (gradient-framed glass shell, frosted cards) built on shadcn/ui (Radix + cva; primitives in `src/components/shadcn`, app wrappers in `src/components/ui`), recharts via the shadcn Chart, Inter + IBM Plex Sans Arabic fonts.

## Setup

1. Install dependencies once from the repo root: `npm install`.
2. Start the local Supabase stack and the API, then seed the demo data (see `backend/README.md`):
   `npm run db:start` → `npm run seed` → `npm run dev:api` (API on http://localhost:3000).
3. Copy the env file and fill in the local anon key (`npx supabase status` in `backend/`):
   `cp dashboard/.env.example dashboard/.env`
4. Run `npm run dev -w dashboard` and open http://localhost:5173.

Demo admin: **admin@demo.local / Demo@12345** (manager: `manager@demo.local`, same password). Employee accounts are signed out with an "admin / manager accounts only" message.

| Script | Purpose |
|---|---|
| `npm run dev -w dashboard` | Dev server on port 5173 |
| `npm run typecheck -w dashboard` | `tsc -b --noEmit` |
| `npm run build -w dashboard` | Type-check and production build to `dist/` |
| `npm run preview -w dashboard` | Serve the production build |

## Environment (`.env`, all public)

| Variable | Example |
|---|---|
| `VITE_API_URL` | `http://localhost:3000` |
| `VITE_SUPABASE_URL` | `http://127.0.0.1:55321` |
| `VITE_SUPABASE_ANON_KEY` | the local anon key |

Values are validated with Zod at startup. Never put the service-role key in a `VITE_*` variable.

## Features

- **Login**: admin / manager only (checks the `app_role` JWT claim; anyone else is signed out). On an API 401 the session is refreshed once and the request retried, otherwise you're sent back to `/login`.
- **Reset password** (`/reset-password`, public): the Supabase recovery link lands here and sets a new password for any account (employees too). Add `http://localhost:5173/reset-password` to the Auth redirect allow-list.
- **Dashboard**: KPI cards (clocked in now, hours this week, overtime this week, late arrivals today), a live "who is clocked in" board (Supabase Realtime on `time_entries` and `breaks`, with timers and on-break badges), and an hours-per-day bar chart for the week.
- **Time entries**: filter by employee, date range, status and open entries, with pagination. Correct times in Cairo time; the note is mandatory and checked against the shared Zod schema, and server field errors appear on the matching field. Approve closed entries.
- **Shifts & reports**: a weekly shift planner (employees × days; click an empty cell to create a shift, click a shift to edit or cancel it, with location presets and overnight shifts). Reports by day, week or month with presets, an employee filter, totals, hours against the weekly target (week grouping) and CSV export.
- **Employees**: every account with name, email and role (passwords are never shown). **Add employee** takes only a name, email and weekly target: Supabase emails an invite and the employee sets their own password on `/reset-password`. **Delete** permanently removes an employee account with all its shifts and entries after a confirmation; admin/manager accounts and your own account can't be deleted.
- **UX**: sidebar navigation (full on desktop, icons on tablet, drawer on small screens), skeletons, empty and error states with retry, toasts on every action, dark/light theme.
- **Arabic + English**: typed dictionaries (`src/i18n/en.ts`, `ar.ts` typed against the English keys), `dir="rtl"` on `<html>`, Tailwind logical utilities, and `Intl` formatting (`en-GB` / `ar-EG`, timezone `Africa/Cairo`). The choice is saved in `localStorage`.

## Structure

`src/pages/<page>/` · `src/components/ui/` · `src/components/layout/` · `src/features/<feature>/` (TanStack Query hooks) · `src/lib/` (API client with typed `ApiError`, supabase client, time helpers) · `src/i18n/` · `src/auth/` · `src/theme/` · `src/styles/`.
