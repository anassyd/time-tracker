---
name: system-architecture
description: Architecture method for the Time Tracker (Expo mobile + Fastify API + Supabase Postgres/Auth/Storage + React/Vite dashboard) — module boundaries, where logic lives (SQL function vs Fastify service vs client), data flow, RLS-first security layering, monorepo layout, and one-line decisions. Use for architectural decisions, new modules, or evaluating a technology choice against the spec-mandated stack.
---

# System Architecture

The source of truth is `docs/Time_Tracker_Task.pdf`. The plan is the one-page `docs/PLAN.md`; decisions are one line each in `docs/DECISIONS.md`. No long design documents (autonomous delivery mode, `AGENTS.md` §1).

## Reference architecture
```mermaid
flowchart LR
  subgraph Mobile[mobile/ — Expo]
    R[Expo Router screens<br/>Clock · Shifts · History · Profile] --> H[Feature hooks<br/>TanStack Query]
    H --> C[API client]
    C --> S[(SecureStore token)]
  end
  subgraph Dash[dashboard/ — React + Vite]
    P[Pages] --> DC[API client]
    P --> SB[supabase-js: auth + Realtime bonus]
  end
  C -- HTTPS JSON + Bearer --> F
  DC -- HTTPS JSON + Bearer --> F
  subgraph API[backend/ — Fastify]
    F[Plugins: helmet · cors · rate-limit ·<br/>Zod · auth app_role · errors] --> RT[Route modules]
    RT --> SV[Services<br/>request-scoped Supabase client]
  end
  SV -- "user JWT → RLS · rpc()" --> DB[(Supabase Postgres<br/>tables · RLS · SECURITY DEFINER fns)]
  SV --> ST[(Storage: avatars · exports)]
  SB --> AU[Supabase Auth]
```

## Principles
1. **The spec stack is fixed:** Expo, Fastify, Supabase, React/Vite/Tailwind, Zod, SecureStore. No ORM.
2. **Contract first:** the `shared/` Zod schemas + the route table in `AGENTS.md` §4. Mobile, dashboard and backend build against it in parallel.
3. **Put each piece of logic in the right layer:**
   | Concern | Lives in |
   |---|---|
   | Invariants that need atomicity (one open entry per user, one running break per entry, server timestamps, break rules at clock-out, correction with mandatory note, approval) | **Postgres SECURITY DEFINER functions** |
   | Who can see or modify which rows | **RLS policies** (+ Fastify guards as the first layer) |
   | HTTP concerns, validation, CSV generation, avatar upload, Storage | **Fastify services/routes** |
   | Live timers, break-rule warnings, UX state | **Mobile** (derived from server timestamps) |
   | Admin workflows (corrections, approvals, shift planning, reports) | **Dashboard** |
4. **RLS first:** the backend uses a request-scoped Supabase client carrying the caller's JWT. The service-role client is only for the seed and Auth-admin operations.
5. **Computed, not stored:** worked hours, overtime and late arrivals are derived from shifts, entries and breaks in the facility timezone (definitions: G-02, G-03 in `AGENTS.md`).
6. **Stateless API.**

## Module boundaries (backend)
`auth` · `shifts` · `time-entries` (incl. breaks) · `reports` · `health`. A module never imports another module's internals. Shared helpers go in `src/lib/`, contract types in `shared/`.

## Decisions
One line per decision in `docs/DECISIONS.md`: `D-NN — decision — reason`. Record it and keep going.

## Quick checklist
- [ ] Traces to the spec or a recorded default.
- [ ] Logic is in the right layer. RLS covers new tables and functions. No `anon` access.
- [ ] Handles: expired session, double tap on clock-in, a break left running at clock-out, day/week boundaries in the facility timezone, no planned shift today.
