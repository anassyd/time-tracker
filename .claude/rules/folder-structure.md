# Folder Structure Rules

Canonical layout: `CLAUDE.md` §3. The spec requires the sub-projects `/mobile`, `/backend`, `/dashboard`.

## backend/
- `src/app.ts` (buildApp), `src/server.ts` (listen), `src/config/`, `src/plugins/`, `src/modules/<feature>/`, `src/lib/`.
- `test/` holds integration tests (`*.test.ts`) and `test/helpers/` (app factory, users, tokens).
- `scripts/` holds `seed.ts`.
- `supabase/` holds the CLI config, `migrations/`, `tests/` (pgTAP `*.test.sql`), and `seed.sql` only if needed (pick the quickest working option and record it in `docs/DECISIONS.md`).
- A module never imports another module's internals. Shared code goes to `lib/` or `shared/`.

## mobile/
- `src/app/` holds Expo Router routes only (thin screens): `(auth)` and `(app)` with the tabs Clock · Shifts · History · Profile.
- `src/features/<feature>/` holds `api/`, `components/`, `hooks/`, `store/`, `types.ts`, `__tests__/`.
- `src/components/ui/`, `src/lib/` (api client, secure storage, time helpers), `src/theme/`.

## dashboard/
- `src/routes/` or `src/pages/` (one folder per page), `src/components/ui/`, `src/features/<feature>/`, `src/lib/` (api client, supabase client), `src/styles/`.

## shared/
- `src/schemas/` (Zod), `src/errors.ts` (error codes), `src/index.ts`. No runtime dependencies besides `zod`. No Node-only or React Native-only APIs.

## docs/
- `Time_Tracker_Task.pdf` (spec), `PLAN.md` (one page), `DECISIONS.md` (one line per decision).

A new top-level folder gets a line in `docs/DECISIONS.md`.
