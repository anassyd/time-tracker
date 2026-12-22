---
paths:
  - "backend/supabase/**"
  - "backend/scripts/seed.ts"
---
# Database Rules (Supabase PostgreSQL, no ORM)

## Migrations
- They live in `backend/supabase/migrations/<timestamp>_<snake_case>.sql`, created with `npx supabase migration new <name>`.
- Apply locally with `npx supabase db reset` (the local stack only). Never `supabase db push` or `supabase link` to a hosted project (hard limit).
- Nothing is shared yet, so migrations may be refined in place during the build. Once shared, add new ones instead.
- Each migration is idempotent where practical (`create ... if not exists`, `create or replace function`).

## Schema
- Spec tables: `profiles` (name, role, weekly_target_hours), `shifts`, `time_entries`, `breaks`, `break_rules`.
- Tables are snake_case plurals in `public`. Every table has `id`. Mutable tables have `created_at` and `updated_at` (with an `updated_at` trigger).
- Keep the spec's column names exactly (`planned_start`, `planned_end`, `clock_in`, `clock_out`, `corrected_by`, `correction_note`, `start_at`, `end_at`, `min_work_minutes`, `required_break_minutes`, …). Mark extensions in `DATABASE_DESIGN.md`.
- `timestamptz` for instants, UTC storage. Facility timezone via a DB-configured helper such as `public.app_timezone()` (default `Africa/Cairo`, G-09).
- Make `on delete` explicit on every FK. Index every FK and every filter or sort column used by an endpoint.
- Put invariants in constraints: CHECKs (`planned_end > planned_start`, `clock_out > clock_in`, `end_at > start_at`, `time_entries.status in ('pending','approved','corrected')`, positive rule minutes, lengths) and partial unique indexes (one open entry per user: `where clock_out is null`; one running break per entry: `where end_at is null`).

## Security
- `alter table ... enable row level security` on **every** public table, in the same migration that creates it.
- Policies use `(select auth.uid())` and `(select public.is_admin())`, the Supabase-recommended form.
- No policy grants anything to `anon`.
- SECURITY DEFINER functions: `set search_path = ''`, fully-qualified names, an explicit caller/role check at the top, `revoke execute ... from public, anon`, then grant to `authenticated` only where intended.
- Employees have no direct write access to `time_entries` or `breaks`; writes go through the functions. A correction always stores `corrected_by` and a non-empty `correction_note`.
- Storage buckets for avatars and CSV exports are private, with `storage.objects` policies scoped by owner or admin.

## Functions & transactions
- Multi-statement business writes (for example closing an entry and applying break rules, or a correction with its note and status change) happen inside one function, which is one transaction. Lock the user's open entry (`for update`) so concurrent clock actions can't race.
- Raise domain errors as `raise exception using errcode = 'P0001', message = '<CODE>', detail = '<human text>'` so the backend can map them.
- Pass explicit "now" parameters (with `now()` as the default) to time-dependent functions, so tests are deterministic.

## Tests
- pgTAP in `backend/supabase/tests/*.test.sql`, run with `npx supabase test db`. Every function and policy has tests, including denial cases for `anon` and the wrong role.
