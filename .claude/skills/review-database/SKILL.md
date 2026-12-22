---
name: review-database
description: Workflow command — review the Supabase SQL layer (migrations, constraints, indexes, RLS and storage policies, SECURITY DEFINER functions, time-entry invariants, pgTAP coverage) and the backend's query patterns; produce a findings report. Invoke as /review-database [schema | rls | functions | migrations | queries].
argument-hint: "[schema | rls | functions | migrations | queries]"
---

# /review-database

> **Autonomous delivery mode (`CLAUDE.md` §1):** don't stop for approval, don't ask the owner questions, and don't write long PRD/design documents. Use the G-xx defaults in `CLAUDE.md` or the simplest reasonable option, record it in one line in `docs/DECISIONS.md`, and keep building. Gates: typecheck + build + an API smoke test. Hard limits (`CLAUDE.md` §12) still apply.

Scope: **$ARGUMENTS** (default: everything)

## Steps
1. Delegate to **database-engineer** in *review mode* (read-only, no edits unless the user asks afterwards).
2. Run the read-only checks (local stack):
   ```bash
   cd backend && npx supabase db reset && npx supabase test db && npx supabase db diff
   ```
   (`db reset` is local and allowed. `db diff` should report no drift.)
3. **Schema**: spec column names kept, extensions documented, CHECK constraints, FK `on delete`, indexes on FKs and filter/sort columns.
4. **RLS**: every public table has RLS enabled. No `anon` grants. Employees read only their own shifts, entries and breaks and can't write `time_entries` or `breaks` directly. Policies use `(select auth.uid())`.
   `grep -n "enable row level security" backend/supabase/migrations/*.sql`
5. **Functions**: every SECURITY DEFINER function has `set search_path = ''`, a role check, and execute revoked from anon. Domain errors use P0001 codes.
   `grep -n "security definer" -A3 backend/supabase/migrations/*.sql`
6. **Invariants**: one open entry per user and one running break per entry (partial unique indexes + `for update` locks), server timestamps, break rules at clock-out, mandatory correction note with `corrected_by`, valid status transitions (`pending` / `corrected` / `approved`).
7. **Queries** (`backend/src`): pagination everywhere, the request client used (not the admin one), no N+1 loops of `.from()` calls.
8. **Tests**: every function and policy has allow and deny pgTAP tests.

## Report (`docs/reviews/database-YYYY-MM-DD.md`)
Findings by severity (Blocker/Major/Minor) with `file:line`, the issue, the impact and the fix, plus the real output of the commands.
