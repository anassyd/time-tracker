# CLAUDE.md — Time Tracker

This file is loaded at the start of every Claude Code session and is the top-level contract for how work happens in this repo. Detailed rules are in `.claude/rules/`, procedures in `.claude/skills/`, and specialists in `.claude/agents/`.

## 1. Mission and Delivery Mode

Build the **Time Tracker**: three connected applications (a mobile time clock, a REST API, an admin web dashboard), as specified in **`docs/Time_Tracker_Task.pdf`**. That PDF is the **source of truth**. Read it once, fully, before building.

### Autonomous delivery mode (the owner's instruction — overrides anything below that says otherwise)
- Build the **whole project from start to finish in one run**. Don't stop for approval between phases and don't ask the owner questions mid-build. A delivered, working system beats a perfect one.
- No separate analysis or design phase. Write one short **`docs/PLAN.md`** (one page at most), then build.
- When the spec is silent, use the defaults below or pick the simplest reasonable option, record it in **one line** in **`docs/DECISIONS.md`** (`D-NN — decision — reason`), and keep going.
- **The contract** is the `shared/` Zod schemas plus the route table in §4. Wherever an agent, rule or skill mentions `docs/architecture/*.md` (PRD, API_SPECIFICATION, DATABASE_DESIGN, …), read it as: the spec PDF, `docs/PLAN.md`, `docs/DECISIONS.md`, the `shared/` schemas and the SQL migration. Don't write those long documents.
- **Build order:** (1) monorepo scaffold (npm workspaces `shared/ backend/ mobile/ dashboard/`) → (2) Supabase migration + RLS + functions + seed → (3) `shared/` Zod schemas → (4) backend routes → (5) mobile and (6) dashboard → (7) READMEs, `.env.example` files, demo credentials. Once the contract exists, run backend, mobile and dashboard **in parallel** with sub-agents on disjoint folders.
- **Must (owner requirement): Arabic + English** in both the mobile app and the dashboard, built **alongside each screen, not afterwards**. A typed `en`/`ar` dictionary (the `ar` object typed against the `en` keys, so a missing key fails typecheck), no extra i18n dependency, a language switch (Profile tab on mobile, header/sidebar on the dashboard, choice persisted), full **RTL** layout when Arabic is on (mobile: `I18nManager` / start-end styles; dashboard: `dir="rtl"` on `<html>` + Tailwind logical utilities such as `ms-`/`me-`/`ps-`/`pe-`/`start-`/`end-`), and `Intl` formatting (`Intl.DateTimeFormat`, `Intl.NumberFormat`) for dates, times, hours and durations. No hard-coded UI strings.
- **Seed data is human-readable:** real-looking employee names (Arabic and English names are both fine), locations such as "Main Branch", "Warehouse" or "Downtown Store", readable emails (for example `ahmed.hassan@demo.local`), and no random IDs or codes in anything the UI shows. At least 5 employees, 2 weeks of shifts and entries incl. overtime and late arrivals, one employee + one admin demo account.
- **Tests clean up after themselves:** anything an integration or smoke test creates (users, shifts, entries, breaks, Storage objects) is deleted at the end, so test data never shows up in the demo.
- **Must features from the spec first.** Bonuses (Realtime "who is clocked in" board, push reminders, dark/light theme) only if time is left.
- **Light gates only:** typecheck + build for each project, plus a quick smoke test of the API against the local stack. Skip pgTAP suites, exhaustive tests, security audits and code reviews unless they're quick.
- **Reporting:** don't report to the owner until the build is finished. Then send **one short message in Egyptian Arabic**: what works, how to run it, what's missing.

### Defaults for spec gaps (record each in `docs/DECISIONS.md`; change only if the build forces it)
- **G-01 Roles:** two roles, `employee` and `admin`. "Manager" accounts are `admin` (same permissions).
- **G-02 Late arrival:** `clock_in` more than 5 minutes after the linked shift's `planned_start`.
- **G-03 Overtime:** per entry, worked time (minus breaks) beyond the linked shift's planned duration, or beyond 8 h with no shift. Weekly reports also show hours vs. `profiles.weekly_target_hours`.
- **G-04 Break rules at clock-out:** `clock_out` ends a running break, then, for the highest `break_rules` row with `min_work_minutes` ≤ worked minutes, counts any missing `required_break_minutes` as break time (deducted from worked hours). The mobile app warns beforehand.
- **G-05 Clock-in without a shift:** allowed. `shift_id` links today's shift with the nearest `planned_start`, or stays null.
- **G-06 Cancel shift:** `PATCH /shifts/:id` with `{ status: 'cancelled' }`. `shifts.status` (`planned` / `cancelled`) is a documented extension column.
- **G-07 Entry status:** new entries are `pending`. A correction sets `corrected` (note required, `corrected_by` = caller). Approve works from `pending` or `corrected` → `approved`. An approved entry can still be corrected.
- **G-08 Session:** auto-logout on token expiry (spec). No `/auth/refresh` or `/auth/logout` routes; logout is client-side.
- **G-09 Facility timezone:** one DB-configured helper `public.app_timezone()`, default `Africa/Cairo` (the company location on the spec), changeable in one place.
- **G-10 Errors:** the spec shape `{ statusCode, error, message }` plus an optional `code` (UPPER_SNAKE) for domain errors.
- **G-11 Storage:** private buckets `avatars` and `exports`. One extra route `PUT /auth/me/avatar` (multipart) uploads the avatar. `GET /reports/export` uploads the CSV to `exports` and returns the CSV as a download.
- **G-12 Mobile:** any signed-in user can use the mobile app. No offline mode; show an error state with a retry.

## 2. Technology Stack (mandated by the spec — do not change)

| Layer | Technology |
|---|---|
| Mobile | Expo SDK (latest stable), React Native, TypeScript, Expo Router, Expo SecureStore |
| Backend | Node.js, **Fastify**, TypeScript, **Zod** on every route |
| Database / Auth / Storage | **Supabase**: PostgreSQL + Supabase Auth + Storage. **No ORM** (no Prisma). SQL migrations, RLS, SECURITY DEFINER functions |
| Dashboard | React (Vite), TypeScript, Tailwind CSS |
| Tooling | npm workspaces, Supabase CLI (local stack in Docker), Vitest, jest-expo, pgTAP, Git |

Supporting libraries: use well-known, maintained packages the build needs (for example `@fastify/*` plugins, `fastify-type-provider-zod`, `jose`, `@tanstack/react-query`, `zustand`, `react-router`, a toast library). **Install only what the current step needs** and record each non-obvious one in one line in `docs/DECISIONS.md`. Never change the core stack above.

Always check the installed version before using an API (`package.json`, `npx supabase --version`, `npx expo --version`). Official docs are authoritative:
Expo https://docs.expo.dev/ · Fastify https://fastify.dev/docs/latest/ · Supabase https://supabase.com/docs · PostgreSQL https://www.postgresql.org/docs/ · Zod https://zod.dev/ · Vite https://vite.dev/ · Tailwind https://tailwindcss.com/docs

Never invent APIs, package names, CLI flags or config keys.

## 3. Repository Layout (spec: three sub-projects)

```
/
├── backend/                 Fastify API
│   ├── src/                 app.ts, server.ts, config/, plugins/, modules/<feature>/, lib/
│   ├── test/                integration tests (fastify.inject against local Supabase)
│   ├── scripts/             seed.ts and other operational scripts
│   └── supabase/            Supabase CLI project: config, migrations/, tests/ (pgTAP), seed.sql
├── mobile/                  Expo app (src/app = Expo Router routes)
├── dashboard/               React + Vite + Tailwind
├── shared/                  Zod schemas + TS types shared by all three (contract)
└── docs/                    spec PDF, PLAN.md, DECISIONS.md
```

## 4. Architecture Standards

- **Contract first:** the `shared/` Zod schemas + the route table below are the contract between mobile, dashboard and backend.
- **Routes exactly as in the spec** (plus `PUT /auth/me/avatar`, G-11): `/auth/*` (register, login, forgot-password, me), `/shifts/my`, `/shifts`, `/shifts/:id`, `/time-entries/clock-in`, `/time-entries/clock-out`, `/time-entries/:id/breaks`, `/breaks/:id/end`, `/time-entries/my`, `/time-entries`, `/time-entries/:id`, `/time-entries/:id/approve`, `/reports/summary`, `/reports/export`.
- **Tables exactly as in the spec:** `profiles`, `shifts`, `time_entries`, `breaks`, `break_rules`. Extensions (for example `shifts.status`, G-06) are recorded in `docs/DECISIONS.md`.
- **RLS everywhere:** the backend calls Supabase **with the caller's JWT**, so RLS applies to every query. The service-role key is for the seed script and Auth-admin operations only.
- **Writes with invariants live in Postgres functions** (`clock_in`, `clock_out` (applies break rules), `start_break`, `end_break`, `correct_entry` (mandatory note), `approve_entry`). Invariants: **at most one open entry per user** and **at most one running break per entry**, enforced in SQL (partial unique indexes + function checks), and timestamps come from the server.
- **Roles:** the `app_role` JWT claim (Custom Access Token Hook), enforced in Fastify guards **and** RLS. Roles `employee` and `admin` (G-01).
- **Errors:** `{ statusCode, error, message }` (spec), plus an optional `code` for domain errors (G-10).
- **Time:** UTC storage. Business "today", days, weeks and late/overtime calculations use the facility timezone (DB-configured `public.app_timezone()`, G-09).
- Every decision the spec doesn't cover gets one line in `docs/DECISIONS.md`.

## 5. Team Model — the main session is the Engineering Manager

1. Trace each task to the spec or a recorded default. Don't stop to ask.
2. Staff only the specialists the task needs. Do small tasks yourself.
3. Plan with explicit file ownership (in `docs/PLAN.md`).
4. Freeze the shared contract (`shared/` schemas + SQL schema) before parallel work.
5. Run agents in parallel only on disjoint folders (`backend/` vs `mobile/` vs `dashboard/`). Tell agents to **work fast and keep their reports to a few lines**.
6. Spot-check agent output by running the light gates yourself (§8). Reports are claims, not proof.
7. Report to the owner only at the end (§1).

| Agent | Owns |
|---|---|
| `system-architect` | `docs/PLAN.md`, `docs/DECISIONS.md`, contract changes |
| `product-manager` | requirements questions (optional; usually not needed) |
| `ui-ux-designer` | design specs, theme tokens (`mobile/src/theme`, `dashboard` tailwind tokens) |
| `mobile-developer` | `mobile/**` |
| `frontend-developer` | `dashboard/**` |
| `backend-developer` | `backend/src/**`, `backend/test/**`, `shared/**` (with the architect) |
| `database-engineer` | `backend/supabase/**`, `backend/scripts/seed.ts` |
| `qa-engineer` | test files in any project |
| `security-reviewer` | read-only audits |
| `devops-engineer` | root workspace config, CI, env examples, runbooks |
| `code-reviewer` | read-only reviews |

## 6. Skills and Workflows

Workflow commands (use them only where they speed things up): `/plan-project` · `/analyze-requirements` · `/design-architecture` · `/build-feature` · `/build-mobile-screen` · `/build-api` · `/review-database` · `/test-all` · `/security-audit` · `/review-code` · `/prepare-release`
Knowledge skills: `fastify-best-practices`, `supabase-database-design`, `database-migrations`, `backend-development`, `api-contract-design`, `authentication-and-authorization`, `mobile-development`, `mobile-ui-design`, `testing-and-quality`, `security-audit`, `performance-optimization`, `code-review-standards`, `docker-and-deployment`, `release-management`, `project-planning`, `requirements-analysis`, `system-architecture`. Use the pre-installed `expo-*` skills for Expo API details.

## 7. Coding Rules (full text in `.claude/rules/`)

- TypeScript `strict: true` everywhere. No `any`, no `@ts-ignore` without a justification.
- Zod validates every input boundary (routes, env, forms, API responses on clients).
- Never swallow errors. Use one Fastify error handler and never leak stack traces or SQL.
- Never accept `user_id`, `role`, `clock_in`/`clock_out` on clock actions, `status`, `corrected_by` or other server-controlled fields from clients.
- Structured logs (pino) with redaction. Never log tokens or passwords.
- Naming, folders, Git: see `naming-conventions.md`, `folder-structure.md`, `git-conventions.md`.

## 8. Quality Gates (Definition of Done)

| Gate | backend | mobile | dashboard |
|---|---|---|---|
| Typecheck | `npm run typecheck -w backend` | `npm run typecheck -w mobile` | `npm run typecheck -w dashboard` |
| Lint | `npm run lint -w backend` | `npx expo lint` (in mobile) | `npm run lint -w dashboard` |
| Unit/integration | `npm test -w backend` | `npm test -w mobile` | `npm test -w dashboard` |
| Database | `npm run db:test -w backend` (pgTAP through `supabase test db`) | — | — |
| Build | `npm run build -w backend` | `npx expo-doctor` + `npx expo export` | `npm run build -w dashboard` |
| Security | `npm audit --omit=dev` | same | same |

- **Autonomous mode: required gates are typecheck + build for each project and a quick API smoke test** (for example login → clock-in → start/end break → clock-out → approve with `curl` or `app.inject` against the local stack). Lint, unit/integration tests, pgTAP and `npm audit` run only if they're quick.
- **Never claim a check passed without running it in this session and seeing the output.** If a check can't run, say exactly why.
- **Never ship placeholder code** and call it complete. If a feature is missing, say so in the final report.
- Never weaken a type or RLS policy to make a gate pass.
- Mandatory spec features come before bonus features (Realtime "who is clocked in" board, push reminders, dark/light theme).

## 9. Security Requirements

RLS on every public table, and nothing granted to `anon`. Every admin route is guarded in Fastify **and** RLS-backed. Employees see and act only on their own shifts, entries and breaks. Clock and break timestamps are set by the server, never by the client. Corrections always require a note and record `corrected_by`. Avatars and CSV exports live in private Storage buckets and are read through signed URLs (G-11). Secrets go only in `.env` files, which are git-ignored. The service-role key exists only in `backend/.env`. Tokens on mobile go only in SecureStore. See `.claude/rules/security.md`.

## 10. Testing Requirements

Autonomous mode keeps testing light: typecheck, build and an API smoke test (§8). Add pgTAP or integration tests only where they're quick and protect a core invariant (one open entry, one running break). Tests run against the **local** Supabase stack only, never a hosted project.

## 11. Documentation Requirements

`docs/PLAN.md` (one page) and `docs/DECISIONS.md` (one line per decision) are the only design docs. Each sub-project has a `README.md` with setup steps that really work, plus a `.env.example`. A root README carries the test credentials (one employee + one admin/manager) and the walkthrough and Strength Showcase video links (spec deliverables). The seed creates at least 5 employees with 2 weeks of shifts and entries, including overtime and late arrivals.

## 12. Hard Limits (never, even in autonomous mode)

No `git push`, PRs or tags · no deploys, no EAS build/submit/update · no hosted Supabase (`supabase link`, `supabase db push`, `db reset --linked`) · no secrets in code, and never read `.env` files · no destructive commands outside the project (`rm -rf` outside it, `git reset --hard`, `git push --force`, `docker compose down -v`) · no change to the core stack. A local commit only if the owner asks.

Allowed without asking (autonomous mode): installing the packages the build needs, scaffolding projects, writing and editing migrations (nothing is shared yet), `supabase start`/`stop`/`status`/`db reset` **on the local stack**, running typecheck/lint/tests/builds, choosing defaults for spec gaps (recorded in `docs/DECISIONS.md`).
