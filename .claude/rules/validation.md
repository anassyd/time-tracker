# Validation Rules

## Backend (Zod — spec: "Zod validation on every route")
- Every route declares Zod schemas for params, querystring, body and response. Objects are `.strict()` (unknown keys → 400).
- Strings have min/max lengths. Numbers have bounds. Arrays have `.max()`. IDs use `z.string().uuid()`. Timestamps use `z.string().datetime({ offset: true })`. Times of day are `HH:mm` regexes.
- Query numbers use `z.coerce.number().int()` with bounds. Pagination: `page ≥ 1`, `1 ≤ pageSize ≤ 100`.
- Server-controlled fields (`userId`, `role`, `id` on create, clock/break timestamps on clock and break actions, `status`, `correctedBy`) are never accepted. Corrections (`PATCH /time-entries/:id`) require a non-empty `correctionNote`.
- Filters (spec): shifts by employee & week and by date range; entries by employee, date and status.
- Env vars are validated with Zod at startup, and the process exits on an invalid config.
- Business validation (one open entry, one running break, break rules, correction note, valid status transitions) lives in SQL functions and maps to 403/409/422.

## Database
- CHECK constraints and partial unique indexes mirror the critical invariants, so bad data can't enter even if the API is bypassed.

## Clients (mobile, dashboard)
- Use the **same Zod schemas from `shared/`** for forms. Client validation is for UX only, so always handle a server 400 and map `details[].path` to fields.
- Parse API responses with the shared schemas at the client boundary in dev and tests at least.
- Validate route params (ids) before using them; never trust them for authorization.
