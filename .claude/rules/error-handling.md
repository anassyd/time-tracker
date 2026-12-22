# Error Handling Rules

## General
- Never swallow errors. `catch (error: unknown)`, then narrow.
- The spec error shape is `{ statusCode, error, message }`. Domain errors add a stable UPPER_SNAKE `code` (from `shared/src/errors.ts`, G-10). Clients branch on `code`, never on `message`.

## Backend (Fastify)
- Use one `app.setErrorHandler`, which renders `{ statusCode, error, message }` (`error` = the HTTP reason phrase), plus `code` (domain errors) and `details` (validation).
- Throw `AppError` from services. Map Zod errors → 400. Map Postgres function errors (SQLSTATE `P0001`, message = code) through a single table in `lib/errors.ts`, for example: already clocked in → 409, no open entry → 409, break already running → 409, no running break → 409, correction without a note → 422, `FORBIDDEN` → 403. The list lives in `shared/src/errors.ts`.
- PostgREST errors: unique violation `23505` → 409, RLS denial or no rows → 404/403 per the route contract.
- 5xx: a generic message, the full error logged with the request ID. Never return SQL, stack traces or internal paths.
- `setNotFoundHandler` returns the same error shape (404).

## Mobile
- The API client converts responses into a typed `ApiError { statusCode, message, code?, details? }`.
- Clock and break actions are never retried blindly on a network error: refetch the current state first (the server enforces one open entry and one running break).
- An expired token → auto-logout (spec, G-08).
- Screens render error states with a retry. There's a root error boundary.

## Dashboard
- Every mutation shows a toast on success and on error (spec). Every query renders an error state with a retry.
- 401 → `supabase.auth.refreshSession()` once, then redirect to `/login`.
