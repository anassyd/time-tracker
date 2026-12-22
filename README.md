# Time Tracker

Mobile time clock · REST API · admin dashboard: one connected system.

| Project | Stack | Docs |
|---|---|---|
| [`mobile/`](mobile/README.md) | Expo SDK 58 · React Native · Expo Router · SecureStore · TanStack Query | Employee app: clock in/out, breaks, shifts, history, profile |
| [`backend/`](backend/README.md) | Node.js · Fastify 5 · Zod · Supabase (Postgres, Auth, Storage) | REST API, SQL migration, RLS, seed |
| [`dashboard/`](dashboard/README.md) | React 19 · Vite · Tailwind CSS 4 · supabase-js | Admin / manager dashboard |
| [`shared/`](shared/src) | Zod | Request/response schemas and error codes shared by all three |

Both apps ship in **English and Arabic** (full RTL layout), with dark and light themes.

## Architecture

```mermaid
flowchart LR
  M[Mobile app<br/>Expo] -- REST + JWT --> A[Fastify API]
  D[Admin dashboard<br/>React] -- REST + JWT --> A
  D -- Auth, Realtime --> S
  A -- caller's JWT, RLS --> S[(Supabase<br/>Postgres + Auth + Storage)]
```

- **Row Level Security everywhere:** the API verifies the Supabase JWT (JWKS) and forwards each caller's own JWT to Supabase, so RLS applies to every query. Roles (`employee`, `admin`) come from the `app_role` claim added by a Custom Access Token Hook.
- **Business writes run in Postgres functions** (`clock_in`, `clock_out`, `start_break`, `end_break`, `correct_entry`, `approve_entry`). They take server timestamps, apply the break rules at clock-out, and run as one transaction. Partial unique indexes enforce **one open entry per user** and **one running break per entry**, even under races.
- **One read model:** worked, break, overtime and late minutes come from a single `security_invoker` view, so the mobile app, the dashboard and the CSV export always show the same numbers.
- **Live board:** the dashboard uses Supabase Realtime only as a change signal and refetches through the API, so live data still passes RLS.
- **One contract:** request/response schemas and error codes live in `shared/` (Zod) and are used by the API and both clients.
- Avatars and CSV exports live in private Storage buckets. Design notes: [`docs/PLAN.md`](docs/PLAN.md) · decisions for spec gaps: [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Demo credentials (after `npm run seed`)

| Role | Email | Password |
|---|---|---|
| Employee (mobile app) | `employee@demo.local` (Ahmed Hassan) | `Demo@12345` |
| Admin (dashboard) | `admin@demo.local` (Mona Adel) | `Demo@12345` |
| Manager (dashboard, admin role) | `manager@demo.local` (Karim Fathy) | `Demo@12345` |

Other seeded employees: `sara.ali@`, `omar.khaled@`, `nour.ibrahim@`, `youssef.mahmoud@`, `laila.samir@demo.local` (same password). The seed holds 2 past weeks of shifts and entries (with late arrivals, overtime, corrected and approved entries) and 2 upcoming weeks of shifts.

## Quick start

Requirements: Node.js 20.19+ (22 recommended), Docker Desktop running.

```bash
# 1. Install all workspaces (root)
npm install
npm run build -w shared

# 2. Start local Supabase (Docker) and apply the migration
cd backend
npx supabase start
npx supabase db reset            # applies supabase/migrations
npx supabase status -o env       # copy ANON_KEY / SERVICE_ROLE_KEY into the .env files below
cd ..

# 3. Env files (fill the keys from step 2)
cp backend/.env.example backend/.env
cp dashboard/.env.example dashboard/.env
cp mobile/.env.example mobile/.env

# 4. Seed demo data, then run everything (separate terminals)
npm run seed
npm run dev:api          # http://localhost:3000  (Swagger UI at /docs when SWAGGER_ENABLED=true)
npm run dev:dashboard    # http://localhost:5173
npm run dev:mobile       # Expo dev server; scan the QR code with Expo Go
```

Local ports: Supabase API `55321`, Postgres `55322`, Studio `55323`, Mailpit (password-reset emails) `55324`, API `3000`, dashboard `5173`.

## Checks

```bash
npm run typecheck                 # all workspaces
npm run build                     # all workspaces
npm run smoke -w backend          # end-to-end API smoke test against the local stack (cleans up after itself)
```
