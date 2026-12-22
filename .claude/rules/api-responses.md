---
paths:
  - "backend/src/**"
  - "shared/**"
  - "mobile/src/lib/api/**"
  - "dashboard/src/lib/api/**"
  - "docs/architecture/API_SPECIFICATION.md"
---
# API Response Rules

Source: the `shared/` Zod schemas + the route table in `CLAUDE.md` §4 (routes exactly as in the spec, no prefix).

- JSON, camelCase fields. Timestamps are ISO-8601 UTC. Dates are `"YYYY-MM-DD"` in the facility timezone (G-09).
- **Success:** the plain resource, or a paginated list `{ items, page, pageSize, total }` (`pageSize` ≤ 100). `GET /time-entries/my` is paginated (spec). `GET /reports/export` returns CSV (`text/csv`), not JSON (also stored in the private `exports` bucket, G-11).
- **Error (spec):**
  ```json
  { "statusCode": 409, "error": "Conflict", "message": "Human readable" }
  ```
  `statusCode`, `error` (the HTTP reason phrase) and `message` are always present. An optional `code` (UPPER_SNAKE) is added for domain errors, and optional `details` (validation paths) for 400s (G-10).
- Status codes: 200 / 201 created / 202 accepted (forgot password) / 204 no content · 400 validation · 401 unauthenticated · 403 wrong role · 404 not found or not visible · 409 conflict (already clocked in, no open entry, break already running, no running break) · 413 / 415 upload · 422 domain rule (for example a correction without a note) · 429 rate limit · 500 internal. The final mapping is fixed in the API spec.
- Error codes are UPPER_SNAKE_CASE constants defined once in `shared/` and used by all clients.
- Response schemas are explicit. Never return raw DB rows (risk: leaking other users' data, internal columns, or a storage path instead of a signed URL).
