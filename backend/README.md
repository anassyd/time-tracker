# Time Tracker — Backend (Fastify + Supabase)

Fastify 5 + TypeScript + Zod (`fastify-type-provider-zod`) on top of a local Supabase stack (Postgres, Auth, Storage).
Every request uses a Supabase client carrying the caller's JWT, so Row Level Security applies; writes with invariants go through Postgres functions (`clock_in`, `clock_out`, `start_break`, `end_break`, `correct_entry`, `approve_entry`).

## Setup
```bash
npm install                      # at the repo root (npm workspaces)
npm run build -w shared          # build the shared contract
cd backend
npx supabase start               # Docker required; ports 553xx (D-16)
npx supabase status -o env       # copy the values into .env
cp .env.example .env             # then fill SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY
npx supabase db reset            # applies supabase/migrations
npm run seed                     # demo users, shifts, entries (idempotent)
npm run dev                      # http://localhost:3000
```

Other scripts: `npm run typecheck`, `npm run build` + `npm start`, `npm test` (unit), `npm run smoke` (end-to-end API smoke test via `app.inject` against the local stack; it creates and deletes its own throwaway user).

Ports: API 3000 · Supabase API 55321 · DB 55322 · Studio 55323 · Mailpit (reset emails) 55324.
Email confirmation is disabled locally, so `/auth/register` returns a session immediately.

## Demo credentials (password `Demo@12345` for all)
| Role | Email | Name |
|---|---|---|
| Admin | admin@demo.local | Mona Adel |
| Admin (manager) | manager@demo.local | Karim Fathy |
| Employee | employee@demo.local | Ahmed Hassan (no open entry — ready to clock in) |
| Employees | sara.ali@, omar.khaled@, nour.ibrahim@, youssef.mahmoud@, laila.samir@demo.local | |

## Routes
| Method | Path | Access |
|---|---|---|
| GET | /health | public |
| POST | /auth/register · /auth/login · /auth/forgot-password | public (rate-limited) |
| GET | /auth/me | signed in |
| PUT | /auth/me/avatar (multipart `file`, JPEG/PNG/WebP ≤ 2 MB) | signed in |
| GET | /shifts/my | signed in (own) |
| GET · POST | /shifts | admin |
| PATCH | /shifts/:id (`{status:'cancelled'}` cancels) | admin |
| POST | /time-entries/clock-in · /time-entries/clock-out | signed in |
| POST | /time-entries/:id/breaks | signed in (own open entry) |
| PATCH | /breaks/:id/end | signed in (own break) |
| GET | /time-entries/my | signed in (own) |
| GET | /time-entries | admin |
| PATCH | /time-entries/:id (correction, note required) | admin |
| PATCH | /time-entries/:id/approve | admin |
| GET | /reports/summary · /reports/export (CSV) | admin |
| GET | /break-rules | signed in |
| GET · POST | /employees (list · invite by email) | admin |
| PATCH · DELETE | /employees/:id (edit name + weekly target · delete employee accounts only, cascades) | admin |
| GET · POST | /leaves (list by employee / date range · record a leave, permission or excuse) | admin |
| PATCH · DELETE | /leaves/:id | admin |
| GET | /docs/json (OpenAPI, when `SWAGGER_ENABLED=true`) | public |

Request/response schemas live in `shared/src/schemas` (`@time-tracker/shared`). Clock and break timestamps are always set by the server.

## Errors
```json
{ "statusCode": 409, "error": "Conflict", "message": "You are already clocked in", "code": "ENTRY_ALREADY_OPEN" }
```
`code` values come from `shared/src/errors.ts`. Validation failures return 400 `VALIDATION_ERROR` with `details: [{ path, message }]`. 5xx responses never include SQL or stack traces; every response carries `x-request-id`.
