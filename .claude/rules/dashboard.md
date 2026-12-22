---
paths:
  - "dashboard/**"
---
# Dashboard Rules (React + Vite + TypeScript + Tailwind)

Design source: `docs/architecture/DASHBOARD_SPECIFICATION.md`.

- **Admin / manager only** (spec): after sign-in, check the `app_role` claim (and `/auth/me`). Employees are signed out. The server enforces it anyway.
- Pages (spec): Login · Dashboard (KPI cards: clocked in now, hours this week, overtime, late arrivals today) · Time Entries (employee / date / status filters, correct times with a mandatory note, approve) · Shifts & Reports (weekly shift planner, hours per day / week / month, overtime, late arrivals, CSV export).
- Auth and Realtime go through `@supabase/supabase-js` with the **anon key only**. All data comes from the backend API with `Authorization: Bearer <access token>`.
- Server state → TanStack Query. Routing → React Router. Forms validate with the shared Zod schemas.
- **Tailwind utility classes throughout** (spec). Tokens in `tailwind.config` / CSS variables. `darkMode: 'class'` is reserved for the bonus (dark/light theme). The Realtime "who is clocked in" board is also a bonus.
- Every data view has a loading skeleton, an empty state and an error state with a retry. **Every action shows a toast** (spec).
- Responsive desktop (≥ 1280) and tablet (768–1279), with a sidebar navigation (spec).
- **Arabic + English (Must):** a typed `en`/`ar` dictionary in `src/lib/i18n/` (no extra dependency), a language switch in the header/sidebar (persisted in `localStorage`), `dir="rtl"` + `lang="ar"` on `<html>` in Arabic, Tailwind logical utilities (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`), `Intl` formatting for dates, hours and numbers, and the CSV export header labels in the current language. No hard-coded UI strings, built with each page.
- No `dangerouslySetInnerHTML`. Never put secrets in `VITE_*` variables (they're public).
- Quality gates: `npm run typecheck -w dashboard` · `npm run lint -w dashboard` · `npm test -w dashboard` · `npm run build -w dashboard`.
